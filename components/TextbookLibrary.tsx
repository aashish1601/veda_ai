"use client";

import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Database,
  Loader2,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import type { RetrievedPassage, TextbookMetadata } from "@/lib/rag/types";

export function TextbookLibrary() {
  const [textbooks, setTextbooks] = useState<TextbookMetadata[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("Mathematics");
  const [classLevel, setClassLevel] = useState("Class X");
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<RetrievedPassage[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);

  const fetchTextbooks = async () => {
    setLoadingList(true);
    try {
      const res = await fetch("/api/textbooks");
      const data = await res.json();
      if (res.ok && Array.isArray(data.textbooks)) {
        setTextbooks(data.textbooks);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    fetchTextbooks();
  }, []);

  const handleIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setStatusMsg(null);
    setErrorMsg(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", title.trim() || file.name.replace(/\.[^.]+$/, ""));
      formData.append("subject", subject.trim() || "General");
      formData.append("classLevel", classLevel.trim() || "All Classes");

      const res = await fetch("/api/textbooks", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to embed textbook");
      }

      const book = data.textbook as TextbookMetadata;
      setTextbooks((prev) => [book, ...prev]);
      setStatusMsg(
        `Embedded "${book.title}" (${book.pageCount} pages, ${book.chunkCount} FAISS chunks).`,
      );
      setFile(null);
      setTitle("");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/textbooks?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete textbook");
      }
      setTextbooks((prev) => prev.filter((b) => b.id !== id));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearching(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/textbooks?q=${encodeURIComponent(searchQuery.trim())}`,
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Search failed");
      }
      setSearchResults(data.results || []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Search failed");
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-foreground">
          Textbook Knowledge Base{" "}
          <span className="rounded-md bg-orange-500/15 px-2 py-0.5 text-lg text-orange-500">
            LangChain + FAISS
          </span>
        </h1>
        <p className="text-sm text-muted-foreground">
          Upload any textbook (PDF, TXT, or Markdown) to embed it into FAISS.
          During exam grading, Gemini &amp; Claude retrieve matching textbook passages to evaluate student answers.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleIngest}
          className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm lg:col-span-5"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Database className="h-4 w-4 text-orange-500" />
            Embed New Textbook
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Textbook Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. NCERT Class X Mathematics"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-orange-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Subject
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Mathematics"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-orange-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Class / Grade
              </label>
              <input
                type="text"
                value={classLevel}
                onChange={(e) => setClassLevel(e.target.value)}
                placeholder="Class X"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border bg-muted/30 px-4 py-5 text-center transition-colors hover:border-orange-500 hover:bg-orange-500/5"
            >
              <Upload className="h-5 w-5 text-foreground" />
              <span className="text-xs font-semibold text-foreground">
                {file ? file.name : "Choose Textbook PDF, TXT, or MD"}
              </span>
              <span className="text-[0.7rem] text-muted-foreground">
                {file
                  ? `${Math.max(1, Math.round(file.size / 1024))} KB selected`
                  : "Text-based PDFs up to 50MB"}
              </span>
            </button>
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setFile(f);
                if (!title) {
                  setTitle(f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
                }
                e.target.value = "";
              }}
            />
          </div>

          <button
            type="submit"
            disabled={!file || uploading}
            className={`flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors ${
              file && !uploading
                ? "bg-foreground text-background hover:bg-foreground/90"
                : "cursor-not-allowed bg-muted text-muted-foreground"
            }`}
          >
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Chunking &amp; Embedding into FAISS...
              </>
            ) : (
              "Embed Textbook"
            )}
          </button>

          {statusMsg && (
            <p className="rounded-lg bg-success/10 px-3 py-2 text-xs font-medium text-success">
              {statusMsg}
            </p>
          )}
          {errorMsg && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {errorMsg}
            </p>
          )}
        </form>

        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <BookOpen className="h-4 w-4 text-orange-500" />
                Indexed Textbooks ({textbooks.length})
              </div>
            </div>

            {loadingList ? (
              <div className="flex items-center gap-2 py-8 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading FAISS library...
              </div>
            ) : textbooks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                No textbooks embedded yet. Upload a textbook on the left to build your FAISS index.
              </div>
            ) : (
              <ul className="space-y-2.5">
                {textbooks.map((book) => (
                  <li
                    key={book.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-border bg-muted/30 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {book.title}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {book.subject} • {book.classLevel} • {book.pageCount} pages •{" "}
                        <span className="font-medium text-orange-600">
                          {book.chunkCount} FAISS vectors
                        </span>
                      </p>
                      <p className="mt-0.5 truncate text-[0.7rem] text-muted-foreground/80">
                        {book.fileName}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(book.id)}
                      aria-label={`Delete ${book.title}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
              <Search className="h-4 w-4 text-orange-500" />
              Test FAISS Vector Retrieval
            </div>
            <form onSubmit={handleSearch} className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ask a question (e.g. State Pythagoras theorem)"
                className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-orange-500"
              />
              <button
                type="submit"
                disabled={searching || textbooks.length === 0 || !searchQuery.trim()}
                className="rounded-xl bg-foreground px-4 py-2 text-xs font-semibold text-background hover:bg-foreground/90 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
              >
                {searching ? "Searching..." : "Search"}
              </button>
            </form>

            {searchResults.length > 0 && (
              <div className="mt-4 space-y-2">
                {searchResults.map((hit, i) => (
                  <div
                    key={`${hit.bookId}-${hit.page}-${i}`}
                    className="rounded-xl border border-border bg-muted/30 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 font-semibold text-foreground">
                      <span>
                        {hit.bookTitle} • Page {hit.page}
                      </span>
                      <span className="rounded bg-orange-500/10 px-1.5 py-0.5 text-[0.65rem] text-orange-600">
                        L2 dist: {hit.score.toFixed(3)}
                      </span>
                    </div>
                    <p className="mt-1.5 leading-relaxed text-foreground/80">
                      {hit.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
