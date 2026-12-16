"use client";

import { useRef, useState } from "react";
import { CloudUpload, LoaderCircle } from "lucide-react";
import { useDemo } from "@/lib/store";
import { cn, fileToDataUrl } from "@/lib/utils";

const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Drag & drop / click-to-upload box from the design reference ("Drag & drop or upload").
 * Files are scaled down in the browser and handed back as data URLs.
 */
export function ImageDrop({
  onImages,
  multiple,
  label = "Drag & drop or upload",
  hint = "PNG, JPG up to 5MB",
  className,
  compact,
}: {
  onImages: (dataUrls: string[], files: File[]) => void;
  multiple?: boolean;
  label?: string;
  hint?: string;
  className?: string;
  compact?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const pushToast = useDemo((s) => s.pushToast);

  async function handle(list: FileList | null) {
    if (!list?.length) return;
    const files = Array.from(list).filter((f) => f.type.startsWith("image/"));
    const tooBig = files.filter((f) => f.size > MAX_BYTES);
    if (tooBig.length) pushToast({ kind: "error", title: "Image too large", body: "Please choose images under 5MB." });
    const ok = files.filter((f) => f.size <= MAX_BYTES).slice(0, multiple ? 12 : 1);
    if (!ok.length) return;
    setBusy(true);
    try {
      const urls = await Promise.all(ok.map((f) => fileToDataUrl(f)));
      onImages(urls, ok);
    } catch {
      pushToast({ kind: "error", title: "Couldn't read that image" });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => input.current?.click()}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), input.current?.click())}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        handle(e.dataTransfer.files);
      }}
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed text-center transition-colors",
        compact ? "gap-1.5 px-4 py-card-sm" : "gap-2 px-card py-8",
        over ? "border-brand-500 bg-brand-50" : "border-line-strong bg-white hover:border-brand-400 hover:bg-canvas",
        className
      )}
    >
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple={multiple}
        className="hidden"
        onChange={(e) => handle(e.target.files)}
      />
      <span className="flex size-10 items-center justify-center rounded-full border border-line bg-white text-ink-2 shadow-card">
        {busy ? <LoaderCircle className="size-5 animate-spin" /> : <CloudUpload className="size-5" />}
      </span>
      <span className="text-sm font-semibold text-ink-2">{busy ? "Preparing images…" : label}</span>
      <span className="text-xs text-muted">{hint}</span>
    </div>
  );
}
