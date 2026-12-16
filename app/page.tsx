"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, Check } from "lucide-react";
import { UploadCard, type UploadedFile } from "@/components/UploadCard";
import { QuestionList } from "@/components/QuestionList";
import { AnswerCanvas } from "@/components/AnswerCanvas";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import type { Question } from "@/lib/mock-data";
import type { TextbookMetadata } from "@/lib/rag/types";
import { prepareDocumentForExtraction } from "@/lib/pdf-to-images";
import Image from "next/image";
import heroImage from "@/app/image/image.png";

export default function Home() {
  const [questionFile, setQuestionFile] = useState<UploadedFile | null>(null);
  const [answerFile, setAnswerFile] = useState<UploadedFile | null>(null);
  const [processing, setProcessing] = useState(false);
  const [processed, setProcessed] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [mobilePanel, setMobilePanel] = useState<"questions" | "answers">("questions");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [extractedData, setExtractedData] = useState<Question[]>([]);
  const [textbooks, setTextbooks] = useState<TextbookMetadata[]>([]);
  const [selectedBookIds, setSelectedBookIds] = useState<string[]>([]);
  const [usedTextbooks, setUsedTextbooks] = useState<string[]>([]);
  const [modelUsed, setModelUsed] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const bothUploaded = Boolean(questionFile && answerFile);

  useEffect(() => {
    let active = true;
    fetch("/api/textbooks")
      .then((res) => res.json())
      .then((data) => {
        if (!active || !Array.isArray(data.textbooks)) return;
        setTextbooks(data.textbooks);
        if (data.textbooks.length > 0) {
          setSelectedBookIds([data.textbooks[0].id]);
        }
      })
      .catch((err) => console.error("Failed to fetch textbooks:", err));
    return () => {
      active = false;
    };
  }, []);

  const toggleBook = (id: string) => {
    setSelectedBookIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const startProcessing = async () => {
    if (!questionFile || !answerFile) return;
    setProcessing(true);
    setErrorMsg(null);
    setIsSidebarCollapsed(true);

    try {
      const [preparedQuestion, preparedAnswer] = await Promise.all([
        prepareDocumentForExtraction(questionFile.file, { drawRulerOverlay: false }),
        prepareDocumentForExtraction(answerFile.file, { drawRulerOverlay: true }),
      ]);

      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionImages: preparedQuestion.images,
          answerImages: preparedAnswer.images,
          answerLines: preparedAnswer.lines,
          textbookIds: selectedBookIds,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to process documents");
      }

      setExtractedData(data.questions || []);
      setUsedTextbooks(Array.isArray(data.usedTextbooks) ? data.usedTextbooks : []);
      setModelUsed(typeof data.modelUsed === "string" ? data.modelUsed : null);

      setProcessing(false);
      setProcessed(true);
      if (Array.isArray(data.questions) && data.questions.length > 0) {
        setActiveId(data.questions[0].id);
      }
    } catch (err) {
      console.error(err);
      setProcessing(false);
      setErrorMsg(
        err instanceof Error ? err.message : "An error occurred during extraction.",
      );
    }
  };

  return (
    <div className="flex h-screen bg-muted/40">
      <Sidebar isCollapsed={isSidebarCollapsed} onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)} />

      <div className="flex min-h-0 flex-1 flex-col">
        <TopBar 
          showBack={processed} 
          onBack={() => {
            setProcessed(false);
            setProcessing(false);
            setQuestionFile(null);
            setAnswerFile(null);
          }} 
        />

        {!processed && !processing && (
          <main className="flex flex-1 flex-col items-center overflow-y-auto px-6 py-10 sm:py-16">
            <div className="w-full max-w-xl text-center">
              <h1 className="text-2xl font-bold text-foreground sm:text-[1.75rem]">
                <span className="relative inline-block">
                  Upload
                  <svg
                    viewBox="0 0 74 8"
                    className="absolute -bottom-1.5 left-0 h-2 w-full text-accent"
                    fill="none"
                  >
                    <path
                      d="M2 5.5C14 1.5 30 1 37 3.5C44 6 60 6.5 72 2.5"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>{" "}
                <span className="rounded-md bg-orange-500/15 px-2 py-0.5 text-orange-500">
                  Question Paper &amp; Answer Sheets
                </span>
              </h1>
              <p className="mt-3 text-sm font-medium text-foreground">
                Upload both files to get started
              </p>

              <div className="mx-auto mt-8 flex h-28 w-28 items-center justify-center overflow-hidden rounded-xl shadow-sm">
                <Image src={heroImage} alt="Hero image" className="h-full w-full object-cover" />
              </div>

              <div className="mt-8 flex flex-col gap-4 sm:flex-row">
                <UploadCard
                  label="Question Paper"
                  file={questionFile}
                  onSelect={setQuestionFile}
                  onClear={() => setQuestionFile(null)}
                />
                <UploadCard
                  label="Answer Sheet"
                  file={answerFile}
                  onSelect={setAnswerFile}
                  onClear={() => setAnswerFile(null)}
                />
              </div>

              <div className="mt-5 rounded-2xl border border-border bg-card p-4 text-left shadow-[0_1px_2px_rgba(16,24,40,0.06)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <BookOpen className="h-3.5 w-3.5 text-orange-500" />
                    Reference Textbook (FAISS RAG)
                  </span>
                  <Link
                    href="/library"
                    className="text-xs font-medium text-orange-500 hover:underline"
                  >
                    Manage Library &rarr;
                  </Link>
                </div>

                {textbooks.length === 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    No textbooks embedded yet.{" "}
                    <Link href="/library" className="font-semibold text-foreground underline">
                      Upload a textbook in My Library
                    </Link>{" "}
                    to evaluate student answers strictly against it.
                  </p>
                ) : (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {textbooks.map((book) => {
                      const selected = selectedBookIds.includes(book.id);
                      return (
                        <button
                          key={book.id}
                          type="button"
                          onClick={() => toggleBook(book.id)}
                          className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                            selected
                              ? "border-orange-500 bg-orange-500/10 text-orange-600"
                              : "border-border bg-muted/40 text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {selected && <Check className="h-3 w-3" />}
                          <span>{book.title}</span>
                          <span className="text-[0.65rem] opacity-75">
                            ({book.subject})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {errorMsg && (
                <p className="mt-4 rounded-xl bg-destructive/10 px-4 py-2.5 text-xs font-medium text-destructive">
                  {errorMsg}
                </p>
              )}

              <button
                type="button"
                onClick={startProcessing}
                disabled={!bothUploaded}
                className={`mx-auto mt-6 flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${bothUploaded
                    ? "bg-foreground text-background hover:bg-foreground/90"
                    : "cursor-not-allowed bg-muted text-muted-foreground"
                  }`}
              >
                Start Extraction
                <ArrowRight className="h-4 w-4" />
              </button>

              <p className="mt-2 text-xs text-muted-foreground">
                Once both files are uploaded, you&apos;ll be able to map answers with questions
              </p>
            </div>
          </main>
        )}

        {processing && (
          <main className="flex flex-1 items-center justify-center">
            <div className="h-64 w-full max-w-md">
              <LoadingSpinner />
            </div>
          </main>
        )}

        {processed && (
          <main className="flex min-h-0 flex-1 flex-col overflow-hidden p-4 md:p-6">
            {(usedTextbooks.length > 0 || modelUsed) && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-orange-500" />
                  <span>
                    {usedTextbooks.length > 0 ? (
                      <>
                        Evaluated against FAISS textbook(s):{" "}
                        <strong className="text-foreground">
                          {usedTextbooks.join(", ")}
                        </strong>
                      </>
                    ) : (
                      "Evaluated without a reference textbook"
                    )}
                  </span>
                </div>
                {modelUsed && (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[0.68rem] font-medium text-foreground">
                    Model: {modelUsed}
                  </span>
                )}
              </div>
            )}
            <div className="mb-3 flex gap-1 rounded-full bg-muted p-1 md:hidden">
              <button
                type="button"
                onClick={() => setMobilePanel("questions")}
                className={`flex-1 rounded-full py-1.5 text-xs font-semibold transition-colors ${mobilePanel === "questions"
                    ? "bg-card text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.08)]"
                    : "text-muted-foreground"
                  }`}
              >
                Questions
              </button>
              <button
                type="button"
                onClick={() => setMobilePanel("answers")}
                className={`flex-1 rounded-full py-1.5 text-xs font-semibold transition-colors ${mobilePanel === "answers"
                    ? "bg-card text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.08)]"
                    : "text-muted-foreground"
                  }`}
              >
                <span className="text-orange-500">Answer Sheet</span>
              </button>
            </div>

            <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-12 md:gap-6">
              <div
                className={`min-h-0 flex-col md:col-span-5 md:flex lg:col-span-4 ${mobilePanel === "questions" ? "flex" : "hidden"
                  }`}
              >
                <QuestionList
                  questions={extractedData}
                  activeId={activeId}
                  onSelect={setActiveId}
                  scored={extractedData.reduce((acc, q) => acc + (q.score || 0), 0)}
                />
              </div>
              <div
                className={`min-h-0 flex-col md:col-span-7 md:flex lg:col-span-8 ${mobilePanel === "answers" ? "flex" : "hidden"
                  }`}
              >
                <AnswerCanvas activeId={activeId} questions={extractedData} answerFile={answerFile} />
              </div>
            </div>
          </main>
        )}
      </div>
    </div>
  );
}