import { NextRequest, NextResponse } from "next/server";
import { gradeAssessmentWithRag } from "@/lib/rag/grader";
import type { PageTextLine } from "@/lib/rag/types";

export const runtime = "nodejs";
export const maxDuration = 60;

async function fileToImageDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error(
      `Unsupported direct file type "${file.type}". Please submit rendered page images or upload from the web UI.`,
    );
  }
  const bytes = Buffer.from(await file.arrayBuffer()).toString("base64");
  return `data:${file.type};base64,${bytes}`;
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let questionImages: string[] = [];
    let answerImages: string[] = [];
    let answerLines: PageTextLine[] = [];
    let textbookIds: string[] = [];

    if (contentType.includes("application/json")) {
      const body = (await req.json()) as {
        questionImages?: unknown;
        answerImages?: unknown;
        answerLines?: unknown;
        textbookIds?: unknown;
      };

      questionImages = Array.isArray(body.questionImages)
        ? body.questionImages.filter((x): x is string => typeof x === "string")
        : [];
      answerImages = Array.isArray(body.answerImages)
        ? body.answerImages.filter((x): x is string => typeof x === "string")
        : [];
      answerLines = Array.isArray(body.answerLines)
        ? (body.answerLines as PageTextLine[])
        : [];
      textbookIds = Array.isArray(body.textbookIds)
        ? body.textbookIds.filter((x): x is string => typeof x === "string")
        : [];
    } else {
      const formData = await req.formData();
      const qImagesRaw = formData.get("questionImages")?.toString();
      const aImagesRaw = formData.get("answerImages")?.toString();
      const idsRaw = formData.get("textbookIds")?.toString();

      if (qImagesRaw) {
        questionImages = JSON.parse(qImagesRaw) as string[];
      } else {
        const qFile = formData.get("questionPaper");
        if (qFile instanceof File) {
          questionImages = [await fileToImageDataUrl(qFile)];
        }
      }

      if (aImagesRaw) {
        answerImages = JSON.parse(aImagesRaw) as string[];
      } else {
        const aFile = formData.get("answerSheet");
        if (aFile instanceof File) {
          answerImages = [await fileToImageDataUrl(aFile)];
        }
      }

      if (idsRaw) {
        const parsed = JSON.parse(idsRaw);
        if (Array.isArray(parsed)) {
          textbookIds = parsed.filter((x): x is string => typeof x === "string");
        }
      }
    }

    if (questionImages.length === 0 || answerImages.length === 0) {
      return NextResponse.json(
        { error: "Both Question Paper and Answer Sheet pages are required." },
        { status: 400 },
      );
    }

    const result = await gradeAssessmentWithRag({
      questionImages,
      answerImages,
      answerLines,
      textbookIds,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Extraction error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "An error occurred during processing";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
