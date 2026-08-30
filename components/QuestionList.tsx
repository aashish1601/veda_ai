import { ChevronDown, Sparkles } from "lucide-react";
import type { Question } from "@/lib/mock-data";

type Props = {
  questions: Question[];
  activeId: string | null;
  onSelect: (id: string) => void;
  scored: number;
};

export function QuestionList({ questions, activeId, onSelect, scored }: Props) {
  return (
    <div className="flex h-full min-h-0 flex-col rounded-2xl bg-card shadow-[0_1px_2px_rgba(16,24,40,0.06)]">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold text-foreground">
          Extracted Questions <span className="text-orange-500">(from question paper)</span>
        </h2>
        <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
          Scored {scored}
        </span>
      </div>

      <ul className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-2">
        {questions.map((q, i) => {
          const active = q.id === activeId;
          const unanswered = q.status === "unanswered";
          return (
            <li key={q.id}>
              <button
                type="button"
                onClick={() => onSelect(q.id)}
                className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${active
                  ? "border-accent bg-accent/5"
                  : "border-transparent bg-muted/50 hover:bg-muted"
                  }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md px-1 text-[0.7rem] font-semibold ${active
                      ? "bg-accent text-accent-foreground"
                      : "bg-card text-muted-foreground shadow-[0_1px_2px_rgba(16,24,40,0.08)]"
                      }`}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.8rem] leading-snug text-foreground">
                      <span className="font-semibold">{q.number}. </span>
                      {q.text}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[0.7rem] font-semibold ${unanswered
                        ? "bg-destructive/10 text-destructive"
                        : "bg-muted text-muted-foreground"
                        }`}
                    >
                      {q.score ?? 0}/{q.total}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-muted-foreground transition-transform ${active ? "rotate-180" : ""
                        }`}
                    />
                  </span>
                </div>

                {active && (
                  <div className="mt-2.5 rounded-lg border border-accent/30 bg-accent/5 p-2.5">
                    <span className="flex items-center gap-1.5 text-[0.7rem] font-semibold text-accent">
                      <Sparkles className="h-3.5 w-3.5" />
                      AI Feedback
                    </span>
                    <p className="mt-1 text-[0.75rem] leading-relaxed text-foreground/80">
                      {q.feedback}
                    </p>
                    {unanswered && (
                      <p className="mt-1.5 text-[0.7rem] font-medium text-destructive">
                        Not answered — no matching region on the <span className="text-orange-500">answer sheet</span>.
                      </p>
                    )}
                  </div>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
