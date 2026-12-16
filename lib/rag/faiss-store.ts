import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { FaissStore } from "@langchain/community/vectorstores/faiss";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Document } from "@langchain/core/documents";
import { getRagEnvConfig } from "./config";
import { createEmbeddings } from "./clients";
import { extractTextbookPages } from "./pdf-loader";
import type { RetrievedPassage, TextbookMetadata } from "./types";

const storeCache = new Map<string, FaissStore>();

function getManifestPath(): string {
  return path.join(getRagEnvConfig().indexRootDir, "manifest.json");
}

function getBookIndexDir(bookId: string): string {
  return path.join(getRagEnvConfig().indexRootDir, bookId);
}

async function ensureIndexRoot(): Promise<void> {
  await fs.mkdir(getRagEnvConfig().indexRootDir, { recursive: true });
}

export async function listTextbooks(): Promise<TextbookMetadata[]> {
  try {
    const raw = await fs.readFile(getManifestPath(), "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TextbookMetadata[]) : [];
  } catch {
    return [];
  }
}

async function saveManifest(items: TextbookMetadata[]): Promise<void> {
  await ensureIndexRoot();
  await fs.writeFile(
    getManifestPath(),
    JSON.stringify(items, null, 2),
    "utf-8",
  );
}

export async function ingestTextbook(params: {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  title: string;
  subject: string;
  classLevel: string;
}): Promise<TextbookMetadata> {
  const pages = await extractTextbookPages(
    params.buffer,
    params.fileName,
    params.mimeType,
  );

  const bookId = `book-${crypto.randomUUID().slice(0, 8)}`;
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000,
    chunkOverlap: 200,
  });

  const docs: Document[] = [];
  for (const p of pages) {
    const splitDocs = await splitter.createDocuments(
      [p.text],
      [
        {
          bookId,
          bookTitle: params.title,
          subject: params.subject,
          classLevel: params.classLevel,
          page: p.page,
        },
      ],
    );
    for (const d of splitDocs) {
      if (d.pageContent.trim().length > 0) {
        docs.push(d);
      }
    }
  }

  if (docs.length === 0) {
    throw new Error("Could not create any text chunks from the uploaded textbook.");
  }

  const embeddings = createEmbeddings();
  const vectorStore = await FaissStore.fromDocuments(docs, embeddings);

  const bookDir = getBookIndexDir(bookId);
  await fs.mkdir(bookDir, { recursive: true });
  await vectorStore.save(bookDir);
  storeCache.set(bookId, vectorStore);

  const record: TextbookMetadata = {
    id: bookId,
    title: params.title,
    subject: params.subject,
    classLevel: params.classLevel,
    fileName: params.fileName,
    pageCount: pages.length,
    chunkCount: docs.length,
    createdAt: new Date().toISOString(),
  };

  const existing = await listTextbooks();
  await saveManifest([record, ...existing]);

  return record;
}

async function loadBookStore(bookId: string): Promise<FaissStore | null> {
  const cached = storeCache.get(bookId);
  if (cached) return cached;

  const bookDir = getBookIndexDir(bookId);
  try {
    await fs.access(path.join(bookDir, "faiss.index"));
  } catch {
    return null;
  }

  const store = await FaissStore.load(bookDir, createEmbeddings());
  storeCache.set(bookId, store);
  return store;
}

export async function queryTextbooks(
  bookIds: string[],
  query: string,
  topK = 3,
): Promise<RetrievedPassage[]> {
  if (!query.trim() || bookIds.length === 0) return [];

  const manifest = await listTextbooks();
  const validIds = bookIds.filter((id) => manifest.some((m) => m.id === id));
  if (validIds.length === 0) return [];

  // Embed the query once and reuse vector across every selected textbook index
  const embeddings = createEmbeddings();
  const queryVector = await embeddings.embedQuery(query);

  const perBookResults = await Promise.all(
    validIds.map(async (bookId) => {
      const store = await loadBookStore(bookId);
      if (!store) return [];

      const totalVectors = store.index.ntotal();
      if (totalVectors <= 0) return [];
      const k = Math.min(topK, totalVectors);

      const rawHits = (await store.similaritySearchVectorWithScore(
        queryVector,
        k,
      )) as [Document, number][];

      return rawHits.map(([doc, score]) => ({
        bookId: String(doc.metadata?.bookId ?? bookId),
        bookTitle: String(doc.metadata?.bookTitle ?? "Textbook"),
        subject: String(doc.metadata?.subject ?? ""),
        classLevel: String(doc.metadata?.classLevel ?? ""),
        page: Number(doc.metadata?.page ?? 1),
        content: doc.pageContent,
        score: Number(score),
      }));
    }),
  );

  // FaissStore uses L2 distance where smaller score = closer semantic match
  return perBookResults
    .flat()
    .sort((a, b) => a.score - b.score)
    .slice(0, topK);
}

export async function deleteTextbook(bookId: string): Promise<boolean> {
  const existing = await listTextbooks();
  const remaining = existing.filter((b) => b.id !== bookId);
  if (remaining.length === existing.length) return false;

  storeCache.delete(bookId);
  await fs.rm(getBookIndexDir(bookId), { recursive: true, force: true });
  await saveManifest(remaining);
  return true;
}
