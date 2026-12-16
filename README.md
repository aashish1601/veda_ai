# Veda AI - Textbook-Grounded Assessment Extraction & Grading

Veda AI is a Next.js 14 application that automates exam grading and handwritten answer mapping using **LangChain**, **FAISS** (`faiss-node`), and multimodal LLMs configured via an OpenAI-compatible gateway.

Teachers upload **any textbook** (PDF, TXT, or Markdown) into **My Library** to embed it into a persistent local **FAISS** vector index. During exam grading, Veda AI extracts each question from the Question Paper, retrieves matching textbook passages from FAISS, evaluates the student's handwritten Answer Sheet against those textbook passages, cites textbook pages in feedback, and highlights each answer with bounding boxes.

## Features

- **Textbook RAG with LangChain & FAISS**: Page-aware text extraction (`unpdf`), chunking (`RecursiveCharacterTextSplitter`), dense embeddings (`OpenAIEmbeddings`), and persistent local vector storage (`FaissStore`).
- **Two-Pass Multimodal Grading**:
  1. Extracts ordered questions and sub-parts (e.g., `7(a)`, `7(b)`) from the Question Paper.
  2. Retrieves relevant textbook passages from FAISS per question and grades the Answer Sheet strictly against the textbook (supporting `CHAT_MODEL` with automatic `CHAT_FALLBACK_MODEL` fallback).
- **Textbook Citations & AI Feedback**: Displays per-question scores, feedback, and cited textbook titles/page numbers/excerpts.
- **Visual Answer Mapping**: Renders multi-page PDFs (`react-pdf`) and images with interactive bounding-box overlays (`Q1`, `Q2`, ...) handling out-of-order answers and multi-page continuations.

## Technology Stack

- **Framework**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS
- **RAG & Vector DB**: `langchain`, `@langchain/core`, `@langchain/community` (`FaissStore`), `@langchain/openai`, `@langchain/textsplitters`, `faiss-node`
- **PDF Processing**: `unpdf` (server-side textbook extraction), `react-pdf` (browser PDF rendering & page rasterization)
- **Validation & Icons**: `zod`, `lucide-react`

## Project Structure

```text
veda_ai/
├── app/
│   ├── api/
│   │   ├── extract/route.ts       # 2-pass RAG grading + bounding-box mapping API
│   │   └── textbooks/route.ts     # Textbook FAISS ingestion, search, list & delete API
│   ├── library/page.tsx           # My Library route for managing FAISS textbooks
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                   # Main Exam upload & split-screen review page
├── components/
│   ├── AnswerCanvas.tsx           # PDF/Image viewer with bounding box overlays
│   ├── LoadingSpinner.tsx
│   ├── QuestionList.tsx           # Questions, scores, AI feedback & textbook citations
│   ├── Sidebar.tsx                # Navigation between Exams (/) and My Library (/library)
│   ├── TextbookLibrary.tsx        # Upload, inspect, search & delete FAISS textbooks
│   ├── TopBar.tsx
│   └── UploadCard.tsx
├── lib/
│   ├── rag/
│   │   ├── clients.ts             # OpenAI-compatible embeddings & chat fallback client
│   │   ├── config.ts              # Environment variable configuration loader
│   │   ├── faiss-store.ts         # LangChain splitter + FaissStore persistence/search
│   │   ├── grader.ts              # 2-pass textbook-grounded grading orchestrator
│   │   ├── pdf-loader.ts          # Page-by-page PDF/TXT/MD textbook extractor
│   │   └── types.ts
│   ├── mock-data.ts               # Question, Region & TextbookCitation types
│   └── pdf-to-images.ts           # Client-side PDF page rasterizer for vision models
├── pdfs/                          # Sample question_paper.pdf & answer_sheet.pdf
├── next.config.js                 # Externalizes native faiss-node binary for Next.js SSR
└── package.json
```

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure `.env`** (see `.env.example`):
   ```env
   CAPGEMINI_API_BASE=https://openai.generative.engine.capgemini.com/v1
   CAPGEMINI_API_KEY=your_api_key_here
   EMBEDDING_MODEL=text-embedding-3-small
   EMBEDDING_DIMENSION=1536
   CHAT_MODEL=claude-haiku-4-5-20251001
   CHAT_FALLBACK_MODEL=openai.gpt-4o
   INDEX_FOLDER=faiss_index
   ```

3. **Run the development server:**
   ```bash
   npm run dev
   ```

4. **Embed a textbook & grade:**
   - Open `http://localhost:3000/library` (**My Library**), upload any textbook PDF/TXT/MD, and verify retrieval with **Test FAISS Vector Retrieval**.
   - Return to `http://localhost:3000` (**Exams**), upload a Question Paper and Answer Sheet, select your embedded textbook(s), and click **Start Extraction**.
