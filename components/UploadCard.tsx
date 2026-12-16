"use client";

import { Upload, X } from "lucide-react";
import { useRef } from "react";

export type UploadedFile = {
  name: string;
  size: string;
  pages: number;
  file: File;
};

type Props = {
  label: string;
  file: UploadedFile | null;
  onSelect: (file: UploadedFile) => void;
  onClear: () => void;
};

function formatSize(bytes: number) {
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(0)}MB` : `${Math.max(1, Math.round(bytes / 1024))}KB`;
}

export function UploadCard({ label, file, onSelect, onClear }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  if (file) {
    const isImage = file.file.type.startsWith("image/");
    return (
      <div className="relative flex min-h-[7.5rem] flex-1 items-center justify-center rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.06)]">
        <div className="flex w-full max-w-[16rem] items-center gap-3 rounded-xl bg-muted/70 px-3 py-2.5">
          <span className="flex h-9 w-8 shrink-0 items-center justify-center rounded-md bg-destructive/10 text-[0.55rem] font-bold tracking-tight text-destructive">
            {isImage ? "IMG" : "PDF"}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-foreground">
              {file.name}
            </span>
            <span className="block text-xs text-muted-foreground">
              {file.size} • {isImage ? "Image" : `${file.pages} Pages`}
            </span>
          </span>
        </div>
        <button
          type="button"
          onClick={onClear}
          aria-label={`Remove ${label}`}
          className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-foreground/25 text-background transition-colors hover:bg-foreground/40"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => inputRef.current?.click()}
      className="flex min-h-[7.5rem] flex-1 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card px-6 py-7 text-center transition-colors hover:border-accent hover:bg-accent/5"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-lg text-foreground">
        <Upload className="h-5 w-5" />
      </span>
      <span className="text-sm font-semibold text-foreground">
        Upload <span className="text-orange-500">{label}</span>
      </span>
      <span className="text-xs text-muted-foreground">Max 10MB</span>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          onSelect({
            name: f.name,
            size: formatSize(f.size),
            pages: Math.max(1, Math.round(f.size / (1024 * 512))),
            file: f,
          });
          e.target.value = "";
        }}
      />
    </button>
  );
}