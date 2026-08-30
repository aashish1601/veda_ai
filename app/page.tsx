"use client";

import { useState } from "react";
import { ArrowRight, GraduationCap } from "lucide-react";
import { UploadCard, type UploadedFile } from "@/components/UploadCard";
import { QuestionList } from "@/components/QuestionList";
import { AnswerCanvas } from "@/components/AnswerCanvas";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import type { Question } from "@/lib/mock-data";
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

  const bothUploaded = Boolean(questionFile && answerFile);

  const startProcessing = async () => {
    if (!questionFile || !answerFile) return;
    setProcessing(true);
    setIsSidebarCollapsed(true);
    
    try {
      const formData = new FormData();
      formData.append("questionPaper", questionFile.file);
      formData.append("answerSheet", answerFile.file);

      const res = await fetch("/api/extract", {
        method: "POST",
        body: formData,
      });
      
      if (!res.ok) throw new Error("Failed to process documents");
      
      const data = await res.json();
      setExtractedData(data.questions);
      
      setProcessing(false);
      setProcessed(true);
      if (data.questions.length > 0) {
        setActiveId(data.questions[0].id);
      }
    } catch (err) {
      console.error(err);
      setProcessing(false);
      alert("An error occurred during extraction.");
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