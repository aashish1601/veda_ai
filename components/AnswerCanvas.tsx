import { Minus, Plus } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import page1 from "@/assets/answer-page-1.jpg";
import page2 from "@/assets/answer-page-2.jpg";
import { UNMATCHED_REGIONS, type Question } from "@/lib/mock-data";
import type { UploadedFile } from "./UploadCard";
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

type Props = {
  activeId: string | null;
  questions: Question[];
  answerFile?: UploadedFile | null;
};

export function AnswerCanvas({ activeId, questions, answerFile }: Props) {
  const [zoom, setZoom] = useState(100);
  const [visiblePage, setVisiblePage] = useState(1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);
  
  const [numPages, setNumPages] = useState<number>(0);

  const active = useMemo<Question | undefined>(
    () => questions.find((q) => q.id === activeId),
    [activeId, questions],
  );

  const fileInfo = useMemo(() => {
    if (answerFile?.file) {
      return {
        src: URL.createObjectURL(answerFile.file),
        isPdf: answerFile.file.type === "application/pdf"
      };
    }
    return null;
  }, [answerFile]);

  const fallbackPages = [page1.src, page2.src];
  const totalPages = fileInfo ? (fileInfo.isPdf ? numPages : 1) : fallbackPages.length;

  useEffect(() => {
    const region = active?.regions[0];
    if (!region) return;
    const el = pageRefs.current[region.page - 1];
    const container = scrollRef.current;
    if (!el || !container) return;
    const top = el.offsetTop + (el.offsetHeight * region.y) / 100 - 60;
    container.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }, [active]);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    const onScroll = () => {
      const mid = container.scrollTop + container.clientHeight / 3;
      let current = 1;
      pageRefs.current.forEach((el, i) => {
        if (el && el.offsetTop <= mid) current = i + 1;
      });
      setVisiblePage(current);
    };
    container.addEventListener("scroll", onScroll, { passive: true });
    return () => container.removeEventListener("scroll", onScroll);
  }, []);

  const renderPageWrapper = (pageNo: number, index: number, isPdf: boolean, imgSrc?: string) => {
    const regions = questions.flatMap((q) =>
      q.regions.filter((r) => r.page === pageNo).map((r) => ({ r, q })),
    );

    return (
      <div
        key={pageNo}
        ref={(el) => {
          pageRefs.current[index] = el;
        }}
        className="relative overflow-hidden rounded-xl bg-card shadow-[0_2px_10px_rgba(16,24,40,0.10)]"
      >
        {isPdf ? (
          <Page
            pageNumber={pageNo}
            renderTextLayer={false}
            renderAnnotationLayer={false}
            className="block w-full [&>canvas]:!w-full [&>canvas]:!h-auto"
          />
        ) : (
          <img
            src={imgSrc}
            alt={`Answer sheet page ${pageNo}`}
            loading="lazy"
            className="block w-full"
          />
        )}
        {regions.map(({ r, q }, i) => {
          const isActive = q.id === activeId;
          return (
            <div
              key={`${q.id}-${i}`}
              className={`pointer-events-none absolute rounded-md border-2 transition-all ${isActive
                  ? "border-success bg-success/20 shadow-[0_0_0_3px_color-mix(in_oklab,var(--success)_25%,transparent)]"
                  : "border-success/35 bg-success/5"
                }`}
              style={{
                left: `${r.x}%`,
                top: `${r.y}%`,
                width: `${r.w}%`,
                height: `${r.h}%`,
              }}
            >
              <span
                className={`absolute -top-0.5 left-0 -translate-y-full rounded-t-md px-1.5 py-0.5 text-[0.65rem] font-semibold text-background ${isActive ? "bg-success" : "bg-success/50"
                  }`}
              >
                Q{q.number}
              </span>
            </div>
          );
        })}
        {UNMATCHED_REGIONS.filter((r) => r.page === pageNo).map((r, i) => (
          <div
            key={`unmatched-${i}`}
            className="pointer-events-none absolute rounded-md border-2 border-dashed border-destructive/60 bg-destructive/5"
            style={{
              left: `${r.x}%`,
              top: `${r.y}%`,
              width: `${r.w}%`,
              height: `${r.h}%`,
            }}
          >
            <span className="absolute -top-0.5 left-0 -translate-y-full rounded-t-md bg-destructive px-1.5 py-0.5 text-[0.65rem] font-semibold text-background">
              Unmatched answer
            </span>
          </div>
        ))}
        <span className="absolute bottom-2 right-3 rounded-full bg-foreground/70 px-2 py-0.5 text-[0.65rem] text-background">
          Page {pageNo}
        </span>
      </div>
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col rounded-2xl bg-card shadow-[0_1px_2px_rgba(16,24,40,0.06)]">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <h2 className="text-sm font-semibold text-orange-500">Answer Sheet</h2>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 rounded-full border border-border px-1 py-0.5">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(60, z - 10))}
              className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-10 text-center text-xs font-medium text-foreground">{zoom}%</span>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(200, z + 10))}
              className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
            Page {visiblePage} of {totalPages || 1}
          </span>
        </div>
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto bg-muted/40 p-4">
        <div
          className="mx-auto"
          style={{ width: `${zoom}%`, maxWidth: `${(zoom / 100) * 46}rem` }}
        >
          {fileInfo?.isPdf ? (
            <Document
              file={fileInfo.src}
              onLoadSuccess={({ numPages }) => setNumPages(numPages)}
              className="flex flex-col gap-4"
            >
              {Array.from({ length: numPages }).map((_, index) => 
                renderPageWrapper(index + 1, index, true)
              )}
            </Document>
          ) : (
            <div className="flex flex-col gap-4">
              {Array.from({ length: totalPages }).map((_, index) => 
                renderPageWrapper(index + 1, index, false, fileInfo ? fileInfo.src : fallbackPages[index])
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
