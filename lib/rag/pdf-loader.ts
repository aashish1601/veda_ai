import { extractText, getDocumentProxy } from "unpdf";
import type { ExtractedPage } from "./types";

/**
 * Extracts text page-by-page from PDF, TXT, or Markdown textbook files.
 */
export async function extractTextbookPages(
  buffer: Buffer,
  fileName: string,
  mimeType: string,
): Promise<ExtractedPage[]> {
  const lowerName = fileName.toLowerCase();
  const isPdf =
    mimeType === "application/pdf" || lowerName.endsWith(".pdf");

  if (!isPdf) {
    const raw = buffer.toString("utf-8").trim();
    if (!raw) {
      throw new Error("Uploaded textbook file is empty.");
    }
    return splitPlainTextIntoPages(raw, 3000);
  }

  const uint8 = new Uint8Array(buffer);
  const pdf = await getDocumentProxy(uint8);

  try {
    const result = await extractText(pdf, { mergePages: false });
    const rawPages = Array.isArray(result.text) ? result.text : [String(result.text ?? "")];

    const pages: ExtractedPage[] = rawPages
      .map((text, idx) => ({
        page: idx + 1,
        text: text.replace(/\s+/g, " ").trim(),
      }))
      .filter((p) => p.text.length > 0);

    if (pages.length === 0) {
      throw new Error(
        "No selectable text was found in this PDF. Please upload a text-based PDF, TXT, or Markdown textbook.",
      );
    }

    return pages;
  } finally {
    await pdf.destroy?.().catch(() => undefined);
  }
}

function splitPlainTextIntoPages(
  text: string,
  charsPerPage: number,
): ExtractedPage[] {
  const paragraphs = text.split(/\n{2,}/);
  const pages: ExtractedPage[] = [];
  let current = "";
  let pageNo = 1;

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;

    if (current.length + trimmed.length + 1 > charsPerPage && current.length > 0) {
      pages.push({ page: pageNo++, text: current.trim() });
      current = trimmed;
    } else {
      current += (current ? "\n\n" : "") + trimmed;
    }
  }

  if (current.trim()) {
    pages.push({ page: pageNo, text: current.trim() });
  }

  return pages;
}
