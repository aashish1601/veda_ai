"use client";

import type { PageTextLine } from "@/lib/rag/types";

export type PreparedDocument = {
  images: string[];
  lines: PageTextLine[];
};

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`Failed to read file ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function drawPercentageRuler(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
) {
  ctx.save();
  const fontSize = Math.max(12, Math.round(width * 0.013));
  ctx.font = `bold ${fontSize}px sans-serif`;

  // Horizontal percentage ruler lines every 5% (helps Vision models avoid vertical drift)
  for (let pct = 5; pct <= 95; pct += 5) {
    const y = (pct / 100) * height;
    const major = pct % 10 === 0;

    ctx.strokeStyle = major
      ? "rgba(220, 38, 38, 0.28)"
      : "rgba(220, 38, 38, 0.12)";
    ctx.lineWidth = major ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();

    if (major) {
      const label = `y=${pct}%`;
      const padX = 4;
      const boxW = ctx.measureText(label).width + padX * 2;
      const boxH = fontSize + 4;

      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.fillRect(2, y - boxH / 2, boxW, boxH);
      ctx.fillRect(width - boxW - 2, y - boxH / 2, boxW, boxH);

      ctx.fillStyle = "rgba(185, 28, 28, 0.9)";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 2 + padX, y);
      ctx.fillText(label, width - boxW - 2 + padX, y);
    }
  }

  // Vertical guide ticks every 10%
  for (let pct = 10; pct <= 90; pct += 10) {
    const x = (pct / 100) * width;
    ctx.strokeStyle = "rgba(37, 99, 235, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();

    const label = `${pct}%`;
    ctx.fillStyle = "rgba(29, 78, 216, 0.85)";
    ctx.textBaseline = "top";
    ctx.fillText(label, x + 2, 2);
  }

  ctx.restore();
}

async function applyRulerToImageDataUrl(dataUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0);
      drawPercentageRuler(ctx, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.88));
    };
    img.onerror = () => reject(new Error("Failed to rasterize image"));
    img.src = dataUrl;
  });
}

function extractLinesFromTextContent(
  items: unknown[],
  viewport: { width: number; height: number; scale: number; transform: number[] },
  transformFn: (m1: number[], m2: number[]) => number[],
  pageNo: number,
): PageTextLine[] {
  type RawToken = {
    str: string;
    xPct: number;
    yPct: number;
    wPct: number;
    hPct: number;
  };

  const tokens: RawToken[] = [];

  for (const raw of items) {
    if (!raw || typeof raw !== "object" || !("str" in raw)) continue;
    const item = raw as {
      str: string;
      transform: number[];
      width: number;
      height: number;
    };
    if (!item.str || !item.str.trim()) continue;

    const tx = transformFn(viewport.transform, item.transform);
    const fontHeight =
      Math.hypot(tx[2], tx[3]) || (item.height || 10) * viewport.scale;
    const x = tx[4];
    const yTop = tx[5] - fontHeight;
    const width = Math.max(1, (item.width || 0) * viewport.scale);

    tokens.push({
      str: item.str,
      xPct: (x / viewport.width) * 100,
      yPct: (yTop / viewport.height) * 100,
      wPct: (width / viewport.width) * 100,
      hPct: (fontHeight / viewport.height) * 100,
    });
  }

  tokens.sort((a, b) => a.yPct - b.yPct || a.xPct - b.xPct);

  const grouped: Array<{
    text: string;
    x: number;
    y: number;
    w: number;
    h: number;
  }> = [];

  for (const tok of tokens) {
    const prev = grouped[grouped.length - 1];
    const tokCenterY = tok.yPct + tok.hPct / 2;
    const prevCenterY = prev ? prev.y + prev.h / 2 : -1;
    const lineTol = prev ? Math.max(prev.h * 0.7, 1.0) : 1.0;

    if (prev && Math.abs(tokCenterY - prevCenterY) <= lineTol) {
      const gap = tok.xPct - (prev.x + prev.w);
      prev.text += (gap > 0.25 ? " " : "") + tok.str;
      const minX = Math.min(prev.x, tok.xPct);
      const maxX = Math.max(prev.x + prev.w, tok.xPct + tok.wPct);
      const minY = Math.min(prev.y, tok.yPct);
      const maxY = Math.max(prev.y + prev.h, tok.yPct + tok.hPct);
      prev.x = minX;
      prev.y = minY;
      prev.w = maxX - minX;
      prev.h = maxY - minY;
    } else {
      grouped.push({
        text: tok.str.trim(),
        x: tok.xPct,
        y: tok.yPct,
        w: tok.wPct,
        h: tok.hPct,
      });
    }
  }

  return grouped.map((line, idx) => ({
    id: `P${pageNo}-L${idx + 1}`,
    page: pageNo,
    text: line.text.trim(),
    x: Number(line.x.toFixed(2)),
    y: Number(line.y.toFixed(2)),
    w: Number(line.w.toFixed(2)),
    h: Number(line.h.toFixed(2)),
  }));
}

/**
 * Converts an uploaded PDF or image File into page images (with optional
 * coordinate ruler overlay for Vision models) and exact PDF text-line coordinates
 * when a PDF text layer is present.
 */
export async function prepareDocumentForExtraction(
  file: File,
  options?: { drawRulerOverlay?: boolean },
): Promise<PreparedDocument> {
  const isPdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

  if (!isPdf) {
    const rawUrl = await fileToDataUrl(file);
    const imgUrl = options?.drawRulerOverlay
      ? await applyRulerToImageDataUrl(rawUrl)
      : rawUrl;
    return { images: [imgUrl], lines: [] };
  }

  const { pdfjs } = await import("react-pdf");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const data = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data });
  const pdf = await loadingTask.promise;

  try {
    const images: string[] = [];
    const lines: PageTextLine[] = [];

    for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
      const page = await pdf.getPage(pageNo);
      const baseViewport = page.getViewport({ scale: 1 });
      const scale = Math.min(2, Math.max(1.25, 1280 / baseViewport.width));
      const viewport = page.getViewport({ scale });

      const textContent = await page.getTextContent();
      const pageLines = extractLinesFromTextContent(
        textContent.items,
        viewport,
        pdfjs.Util.transform,
        pageNo,
      );
      lines.push(...pageLines);

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not create 2D canvas context for PDF rendering");
      }

      await page.render({ canvasContext: ctx, viewport }).promise;

      if (options?.drawRulerOverlay) {
        drawPercentageRuler(ctx, canvas.width, canvas.height);
      }

      images.push(canvas.toDataURL("image/jpeg", 0.88));
      page.cleanup();
    }

    return { images, lines };
  } finally {
    await pdf.destroy();
  }
}

export async function convertDocumentToPageImages(file: File): Promise<string[]> {
  const prepared = await prepareDocumentForExtraction(file);
  return prepared.images;
}
