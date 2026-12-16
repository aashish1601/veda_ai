import { HumanMessage, type MessageContentComplex } from "@langchain/core/messages";
import { z } from "zod";
import type { Question, Region, TextbookCitation } from "@/lib/mock-data";
import { invokeChatWithFallback, parseJsonFromModel } from "./clients";
import { listTextbooks, queryTextbooks } from "./faiss-store";
import type { PageTextLine, RetrievedPassage } from "./types";

const ExtractedQuestionsSchema = z.object({
  questions: z
    .array(
      z.object({
        id: z.string(),
        number: z.string(),
        text: z.string(),
        total: z.coerce.number().int().positive().default(5),
        searchQuery: z.string().optional().default(""),
      }),
    )
    .min(1),
});

const GradedQuestionsSchema = z.object({
  questions: z.array(
    z.object({
      id: z.string(),
      number: z.string(),
      text: z.string(),
      score: z.coerce.number().int().min(0),
      total: z.coerce.number().int().positive(),
      status: z.enum(["answered", "unanswered"]),
      feedback: z.string(),
      lineIds: z.array(z.string()).optional().default([]),
      regions: z
        .array(
          z.object({
            page: z.coerce.number().int().positive(),
            x: z.coerce.number(),
            y: z.coerce.number(),
            w: z.coerce.number(),
            h: z.coerce.number(),
          }),
        )
        .default([]),
      citations: z
        .array(
          z.object({
            bookId: z.string(),
            bookTitle: z.string(),
            page: z.coerce.number().int().positive(),
            excerpt: z.string(),
          }),
        )
        .optional()
        .default([]),
    }),
  ),
});

function buildImageParts(
  labelPrefix: string,
  images: string[],
): MessageContentComplex[] {
  const parts: MessageContentComplex[] = [];
  images.forEach((url, idx) => {
    parts.push({ type: "text", text: `${labelPrefix} — Page ${idx + 1}` });
    parts.push({ type: "image_url", image_url: { url } });
  });
  return parts;
}

async function extractQuestionsFromPaper(questionImages: string[]) {
  const prompt = `You are an expert exam parser.
Inspect the Question Paper page images carefully and extract ALL questions in their exact printed order.

Rules:
- Treat labelled sub-parts as separate entries (for example, "7. (a)" and "7. (b)" must be two entries with number "7(a)" and "7(b)").
- Preserve original question numbering.
- Extract the integer marks allocated to each question as "total" (if marks are not stated, default to 5).
- For each question, generate a short "searchQuery" describing the underlying textbook concepts, theorems, formulas, or definitions needed to answer it.
- Output ONLY raw valid JSON matching this exact structure (no markdown or extra prose):
{
  "questions": [
    {
      "id": "q1",
      "number": "1",
      "text": "Question text here",
      "total": 2,
      "searchQuery": "key concepts and formulas"
    }
  ]
}`;

  const content: MessageContentComplex[] = [
    { type: "text", text: prompt },
    ...buildImageParts("Question Paper", questionImages),
  ];

  const { text, modelUsed } = await invokeChatWithFallback([
    new HumanMessage({ content }),
  ]);

  const parsed = ExtractedQuestionsSchema.parse(parseJsonFromModel(text));
  return { questions: parsed.questions, modelUsed };
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function buildRegionsFromLineIds(
  lineIds: string[],
  lineMap: Map<string, PageTextLine>,
  totalPages: number,
): Region[] {
  const matched = lineIds
    .map((id) => lineMap.get(id.trim()))
    .filter((line): line is PageTextLine => Boolean(line));

  if (matched.length === 0) return [];

  const byPage = new Map<number, PageTextLine[]>();
  for (const line of matched) {
    const p = Math.round(clamp(line.page, 1, totalPages));
    const arr = byPage.get(p) ?? [];
    arr.push(line);
    byPage.set(p, arr);
  }

  const regions: Region[] = [];
  const padX = 1.0;
  const padY = 0.55;

  for (const [page, group] of Array.from(byPage.entries()).sort((a, b) => a[0] - b[0])) {
    const minX = Math.min(...group.map((l) => l.x));
    const minY = Math.min(...group.map((l) => l.y));
    const maxR = Math.max(...group.map((l) => l.x + l.w));
    const maxB = Math.max(...group.map((l) => l.y + l.h));

    const x = clamp(minX - padX, 0.5, 97);
    const y = clamp(minY - padY, 0.5, 97);
    const w = clamp(maxR - x + padX, 2, 99.5 - x);
    const h = clamp(maxB - y + padY, 1.5, 99.5 - y);

    regions.push({
      page,
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      w: Number(w.toFixed(2)),
      h: Number(h.toFixed(2)),
    });
  }

  return regions;
}

export async function gradeAssessmentWithRag(params: {
  questionImages: string[];
  answerImages: string[];
  answerLines?: PageTextLine[];
  textbookIds: string[];
}): Promise<{
  questions: Question[];
  modelUsed: string;
  usedTextbooks: string[];
}> {
  const { questionImages, answerImages, answerLines = [], textbookIds } = params;

  if (questionImages.length === 0 || answerImages.length === 0) {
    throw new Error("Both Question Paper and Answer Sheet pages are required.");
  }

  // Pass 1: Extract structured questions from the Question Paper
  const { questions: extracted } = await extractQuestionsFromPaper(questionImages);

  // FAISS Retrieval: Lookup textbook passages for every extracted question in parallel
  const manifest = textbookIds.length > 0 ? await listTextbooks() : [];
  const activeBooks = manifest.filter((b) => textbookIds.includes(b.id));
  const activeBookIds = activeBooks.map((b) => b.id);

  const retrievedMap = new Map<string, RetrievedPassage[]>();
  if (activeBookIds.length > 0) {
    const entries = await Promise.all(
      extracted.map(async (q) => {
        const query = `${q.text}\n${q.searchQuery ?? ""}`.trim();
        const hits = await queryTextbooks(activeBookIds, query, 3);
        return [q.id, hits] as const;
      }),
    );
    for (const [qId, hits] of entries) {
      retrievedMap.set(qId, hits);
    }
  }

  const questionAndContextSpec = extracted
    .map((q) => {
      const hits = retrievedMap.get(q.id) ?? [];
      const refText =
        hits.length > 0
          ? hits
              .map(
                (h, i) =>
                  `    [Ref ${i + 1} | bookId="${h.bookId}" | bookTitle="${h.bookTitle}" | page=${h.page}]\n    ${h.content}`,
              )
              .join("\n")
          : "    (No textbook reference passages retrieved for this question)";

      return `- id: "${q.id}", number: "${q.number}", total: ${q.total}\n  Question: ${q.text}\n  Retrieved Textbook Context:\n${refText}`;
    })
    .join("\n\n");

  const hasAnswerLines = answerLines.length > 0;
  const answerLinesSpec = hasAnswerLines
    ? `\nIndexed Answer Sheet Lines (CRITICAL: use these exact line IDs in "lineIds" so the UI highlights the exact text):\n${answerLines
        .map((l) => `[${l.id} | p.${l.page} y=${l.y.toFixed(1)}%] ${l.text}`)
        .join("\n")}\n`
    : "";

  const gradingPrompt = `You are an expert AI teaching assistant grading a student's Answer Sheet.
You are provided with:
1. Extracted Questions from the Question Paper (with Retrieved Textbook Passages per question from the FAISS textbook database).
2. The Question Paper page images.
3. The Student's Answer Sheet page images (${answerImages.length} total page(s)) with a red horizontal percentage ruler (y=10%, y=20%, ..., y=90%) and blue vertical percentage guides (10%, 20%, ..., 90%) overlaid for precise localization.
${hasAnswerLines ? "4. The exact indexed text lines extracted from the Answer Sheet PDF." : ""}

Your task for EACH extracted question:
1. Locate the student's answer on the Answer Sheet (answers may be written OUT OF ORDER, may span MULTIPLE PAGES, or some questions may be UNANSWERED; ignore any stray answers written for questions not on the Question Paper).
2. Evaluate and grade the student's answer STRICTLY against the Retrieved Textbook Context (when provided) and factual/mathematical correctness:
   - Check definitions, formulas, theorems, steps, and final answers against the textbook passages.
   - Assign an integer "score" between 0 and "total". Award partial marks fairly when steps/formulas match the textbook but a calculation or minor detail is off, and 0 if wrong or unanswered.
   - Write clear, specific "feedback" explaining what the student got right, missed, or got wrong compared to the textbook.
   - In "citations", include 1-2 relevant citations ONLY from the Retrieved Textbook Context provided for that question (using exact "bookId", "bookTitle", "page", and a concise "excerpt" <= 160 chars). If unanswered or no textbook context exists, return "citations": [].
3. Exact Answer Localization ("lineIds" & "regions"):
   ${
     hasAnswerLines
       ? `- REQUIRED: Include "lineIds" listing EVERY exact line ID (e.g. ["P1-L3", "P1-L4"]) from the Indexed Answer Sheet Lines that belongs to that question's answer (from its question number/heading through its final line, NOT including neighboring questions). If unanswered, set "lineIds": [].`
       : `- There are no selectable PDF text lines; read the exact coordinates directly from the red horizontal "y=XX%" ruler lines and blue vertical "XX%" guides overlaid on the Answer Sheet image. Do NOT guess or push boxes into blank bottom whitespace.`
   }
   - Also return "regions": [{ "page", "x", "y", "w", "h" }] where x, y, w, h are 0..100 percentages tightly enclosing ONLY the actual text/handwriting of that answer (using the ruler guides on the image).
   - If status="unanswered", set "score": 0, "lineIds": [], and "regions": [].

Extracted Questions & Textbook Context:
${questionAndContextSpec}
${answerLinesSpec}
Output ONLY raw valid JSON matching this schema (no markdown fences or commentary):
{
  "questions": [
    {
      "id": "q1",
      "number": "1",
      "text": "...",
      "score": 2,
      "total": 2,
      "status": "answered",
      "feedback": "...",
      "lineIds": ["P1-L3", "P1-L4"],
      "regions": [{ "page": 1, "x": 8, "y": 18, "w": 85, "h": 6 }],
      "citations": [{ "bookId": "...", "bookTitle": "...", "page": 12, "excerpt": "..." }]
    }
  ]
}`;

  const content: MessageContentComplex[] = [
    { type: "text", text: gradingPrompt },
    ...buildImageParts("Question Paper", questionImages),
    ...buildImageParts("Answer Sheet", answerImages),
  ];

  // Pass 2: Evaluate and locate exact answer lines / bounding boxes
  const { text, modelUsed } = await invokeChatWithFallback([
    new HumanMessage({ content }),
  ]);

  const parsed = GradedQuestionsSchema.parse(parseJsonFromModel(text));
  const lineMap = new Map<string, PageTextLine>(answerLines.map((l) => [l.id, l]));

  const sanitized: Question[] = parsed.questions.map((q, idx) => {
    const fallbackExtracted = extracted[idx];
    const total = q.total || fallbackExtracted?.total || 5;
    const isUnanswered = q.status === "unanswered";
    const validHits = retrievedMap.get(q.id) ?? [];

    const citations: TextbookCitation[] = (q.citations ?? [])
      .filter(
        (c) =>
          validHits.some((h) => h.bookId === c.bookId) ||
          activeBooks.some((b) => b.id === c.bookId),
      )
      .map((c) => ({
        bookId: c.bookId,
        bookTitle: c.bookTitle,
        page: Math.max(1, Math.round(c.page)),
        excerpt: c.excerpt.slice(0, 200),
      }));

    let regions: Region[] = [];
    if (!isUnanswered) {
      const snappedRegions =
        lineMap.size > 0 && (q.lineIds?.length ?? 0) > 0
          ? buildRegionsFromLineIds(q.lineIds, lineMap, answerImages.length)
          : [];

      if (snappedRegions.length > 0) {
        regions = snappedRegions;
      } else {
        regions = q.regions.map((r) => {
          const x = clamp(r.x, 0.5, 98);
          const y = clamp(r.y, 0.5, 98);
          return {
            page: Math.round(clamp(r.page, 1, answerImages.length)),
            x,
            y,
            w: clamp(r.w, 2, 99.5 - x),
            h: clamp(r.h, 1.5, 99.5 - y),
          };
        });
      }
    }

    return {
      id: q.id,
      number: q.number,
      text: q.text,
      score: isUnanswered ? 0 : Math.round(clamp(q.score, 0, total)),
      total,
      status: isUnanswered ? "unanswered" : "answered",
      feedback: q.feedback,
      regions,
      citations,
    };
  });

  return {
    questions: sanitized,
    modelUsed,
    usedTextbooks: activeBooks.map((b) => b.title),
  };
}
