# Veda AI - Assessment Extraction & Answer Mapping

Veda AI is an intelligent web application designed to help teachers automate the grading and mapping of student assessments. By uploading a question paper and a student's handwritten answer sheet, the application leverages state-of-the-art multimodal AI (Google Gemini) to extract questions, locate the corresponding handwritten answers, grade them, and provide direct visual highlights on the document.

## 🚀 Features

- **Multimodal AI Processing**: Uses Google Gemini 3.6 Flash to understand both text and handwritten documents simultaneously.
- **Automated Question Extraction**: Intelligently extracts all questions from the uploaded question paper, maintaining their printed order and handling sub-parts (e.g., 11a, 11b) flawlessly.
- **Handwriting Recognition & Mapping**: Reads the handwritten student answer sheet and intelligently maps the answers back to the corresponding questions, even if they were answered out of order.
- **AI Grading & Feedback**: Automatically scores the answers based on the total marks and provides constructive AI-generated feedback.
- **Visual Bounding Boxes**: Highlights the exact region on the answer sheet where the student wrote the answer using dynamically mapped bounding boxes.
- **PDF & Image Support**: Robust support for multi-page PDFs using `react-pdf` and standard image formats.

## 🛠️ Technology Stack

- **Framework**: [Next.js 14](https://nextjs.org/) (App Router)
- **Frontend**: React 18, Tailwind CSS for styling
- **AI Engine**: [Google Generative AI SDK](https://www.npmjs.com/package/@google/generative-ai) (`gemini-3.6-flash`)
- **PDF Rendering**: `react-pdf`
- **Icons**: `lucide-react`

## 📁 File Structure

```text
c:\app_dev\veda_ai\
├── app/
│   ├── api/
│   │   └── extract/
│   │       └── route.ts       # Backend API route that handles communication with Gemini AI
│   ├── globals.css            # Global Tailwind styles and custom utilities
│   ├── layout.tsx             # Root Next.js layout
│   └── page.tsx               # Main application page managing state and dual-panel UI
├── components/
│   ├── AnswerCanvas.tsx       # Renders the uploaded answer sheet (Image/PDF) & bounding box overlays
│   ├── LoadingSpinner.tsx     # Custom animated spinner shown during AI extraction
│   ├── QuestionList.tsx       # Sidebar component displaying extracted questions, scores, and feedback
│   ├── Sidebar.tsx            # Collapsible navigation sidebar
│   ├── TopBar.tsx             # Header component containing the back button
│   └── UploadCard.tsx         # Drag & Drop file upload component for documents
├── lib/
│   └── mock-data.ts           # Type definitions and fallback mock data for testing
├── public/                    # Static assets
└── package.json               # Project dependencies and scripts
```

## ⚙️ How It Works

1. **Upload**: The user uploads two files (Question Paper & Answer Sheet) via the `UploadCard` components on the frontend.
2. **API Request**: When "Start Extraction" is clicked, `page.tsx` packages these files into a `FormData` object and posts it to the `/api/extract` backend route.
3. **AI Processing**: The backend route reads the files, converts them to base64, and prompts the **Gemini 3.6 Flash** multimodal model. The prompt strictly instructs the AI to read the questions, map the handwritten answers, grade them, and return precise `(x, y, w, h)` coordinates for the bounding boxes.
4. **Structured JSON**: Gemini returns a strictly formatted JSON array conforming to our expected schema using Structured Outputs.
5. **Rendering**: The frontend receives the JSON data. `QuestionList` renders the extracted questions and feedback. `AnswerCanvas` uses `react-pdf` (or native `<img>` tags) to render the uploaded document and places CSS absolute-positioned bounding boxes directly over the student's handwritten answers based on the AI's coordinates.

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- A Google Gemini API Key

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/aashish1601/veda_ai.git
   cd veda_ai
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up Environment Variables:
   Create a `.env` file in the root directory and add your Google Gemini API key:
   ```env
   GEMINI_API_KEY=your_api_key_here
   ```

4. Run the Development Server:
   ```bash
   npm run dev
   ```

5. Open your browser and navigate to `http://localhost:3000`.

## ⚠️ Important Notes
- **Browser Compatibility**: Multi-page PDF rendering is heavily reliant on `react-pdf`. For the best performance with large PDFs, ensure your browser is up to date.
- **AI Accuracy**: The accuracy of the bounding boxes and handwriting recognition is dependent on the clarity of the uploaded documents and the reasoning capabilities of the Gemini model.
