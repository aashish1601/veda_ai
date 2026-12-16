import { NextRequest, NextResponse } from "next/server";
import {
  deleteTextbook,
  ingestTextbook,
  listTextbooks,
  queryTextbooks,
} from "@/lib/rag/faiss-store";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  try {
    const query = req.nextUrl.searchParams.get("q")?.trim();
    if (query) {
      const bookIdsParam = req.nextUrl.searchParams.get("bookIds");
      const textbooks = await listTextbooks();
      const targetIds = bookIdsParam
        ? bookIdsParam
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : textbooks.map((b) => b.id);

      const results = await queryTextbooks(targetIds, query, 5);
      return NextResponse.json({ results });
    }

    const textbooks = await listTextbooks();
    return NextResponse.json({ textbooks });
  } catch (error) {
    console.error("GET /api/textbooks error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to load textbooks";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const title = formData.get("title")?.toString().trim() || "";
    const subject = formData.get("subject")?.toString().trim() || "General";
    const classLevel =
      formData.get("classLevel")?.toString().trim() || "All Classes";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please attach a textbook file (PDF, TXT, or MD)." },
        { status: 400 },
      );
    }

    if (file.size > 50 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Textbook file exceeds the 50MB limit." },
        { status: 400 },
      );
    }

    const derivedTitle =
      title || file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
    const buffer = Buffer.from(await file.arrayBuffer());

    const textbook = await ingestTextbook({
      buffer,
      fileName: file.name,
      mimeType: file.type,
      title: derivedTitle,
      subject,
      classLevel,
    });

    return NextResponse.json({ textbook }, { status: 201 });
  } catch (error) {
    console.error("POST /api/textbooks error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to embed textbook";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json(
        { error: "Missing textbook id" },
        { status: 400 },
      );
    }

    const deleted = await deleteTextbook(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Textbook not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/textbooks error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to delete textbook";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
