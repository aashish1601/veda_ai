import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";

export const maxDuration = 60; // Max allowed by Vercel Hobby plan

export async function POST(req: NextRequest) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY environment variable is not set" },
        { status: 500 }
      );
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

    const formData = await req.formData();
    const questionPaper = formData.get("questionPaper") as File;
    const answerSheet = formData.get("answerSheet") as File;

    if (!questionPaper || !answerSheet) {
      return NextResponse.json(
        { error: "Both questionPaper and answerSheet are required" },
        { status: 400 }
      );
    }

    // Convert files to base64 for Gemini API
    const questionMimeType = questionPaper.type;
    const questionBytes = Buffer.from(await questionPaper.arrayBuffer()).toString("base64");

    const answerMimeType = answerSheet.type;
    const answerBytes = Buffer.from(await answerSheet.arrayBuffer()).toString("base64");

    const prompt = `You are an expert AI teaching assistant. I am providing you with two documents:
1. A Question Paper
2. A student's handwritten Answer Sheet

Your task is to:
1. Extract all questions from the question paper in their printed order.
2. For each question, locate the student's answer on the handwritten answer sheet.
3. Grade the answer out of the total marks (deduce total marks from the question paper if present, otherwise assume 5).
4. Provide a brief AI feedback on the answer.
5. Provide the bounding box region for the answer on the answer sheet. The bounding box must be specified as a percentage of the page width and height (x, y, w, h). For example, x: 10, y: 20, w: 80, h: 15. If an answer spans multiple pages or regions, you can provide multiple regions. If a question is not answered, leave the regions array empty.

Important rules:
- Treat labelled sub-parts as separate questions (e.g. 11 (a) and 11 (b) should be two separate entries).
- CRITICAL: You MUST use your spatial reasoning to locate the exact handwritten answer. EVERY single question with status="answered" MUST have at least one bounding box region. Do not skip or group regions lazily.
- Preserve original question numbering.
- Handle questions answered out of order.
- Determine if the status is "answered" or "unanswered".
- You MUST output exactly matching the JSON schema.`;

    const model = genAI.getGenerativeModel({
      model: "gemini-3.6-flash",
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: SchemaType.OBJECT,
          properties: {
            questions: {
              type: SchemaType.ARRAY,
              items: {
                type: SchemaType.OBJECT,
                properties: {
                  id: { type: SchemaType.STRING },
                  number: { type: SchemaType.STRING },
                  text: { type: SchemaType.STRING },
                  score: { type: SchemaType.INTEGER },
                  total: { type: SchemaType.INTEGER },
                  status: { type: SchemaType.STRING },
                  feedback: { type: SchemaType.STRING },
                  regions: {
                    type: SchemaType.ARRAY,
                    items: {
                      type: SchemaType.OBJECT,
                      properties: {
                        page: { type: SchemaType.INTEGER },
                        x: { type: SchemaType.NUMBER },
                        y: { type: SchemaType.NUMBER },
                        w: { type: SchemaType.NUMBER },
                        h: { type: SchemaType.NUMBER },
                      },
                      required: ["page", "x", "y", "w", "h"],
                    },
                  },
                },
                required: ["id", "number", "text", "score", "total", "status", "feedback", "regions"],
              },
            },
          },
          required: ["questions"],
        },
      }
    });

    const response = await model.generateContent([
        { text: prompt },
        { text: "Document 1: Question Paper" },
        { inlineData: { mimeType: questionMimeType, data: questionBytes } },
        { text: "Document 2: Answer Sheet" },
        { inlineData: { mimeType: answerMimeType, data: answerBytes } },
    ]);

    const outputText = response.response.text();
    if (!outputText) {
      throw new Error("Empty response from Gemini API");
    }

    const data = JSON.parse(outputText);

    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Extraction error:", error);
    return NextResponse.json(
      { error: error.message || "An error occurred during processing" },
      { status: 500 }
    );
  }
}
