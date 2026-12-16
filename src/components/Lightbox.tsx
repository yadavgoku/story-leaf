"use client";

import { useCallback, useEffect } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { ART_BY_SRC } from "@/lib/art";
import { cn } from "@/lib/utils";

/**
 * Full-screen image viewer. `index` = null closes it.
 * Usage: <Lightbox images={[{src, title}]} index={i} onIndex={setI} />
 */
export function Lightbox({
  images,
  index,
  onIndex,
}: {
  images: { src: string; title?: string }[];
  index: number | null;
  onIndex: (i: number | null) => void;
}) {
  const open = index !== null && images.length > 0;
  const go = useCallback(
    (d: number) => {
      if (index === null) return;
      onIndex((index + d + images.length) % images.length);
    },
    [index, images.length, onIndex]
  );
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onIndex(null);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, go, onIndex]);
  if (!open) return null;
  const img = images[index!]!;
  const btn =
    "flex size-11 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20";
  return (
    <div className="fixed inset-0 z-[80] flex animate-fade-in flex-col bg-[#0b0f17]/95" role="dialog" aria-modal="true">
      <div className="flex items-center justify-between gap-4 px-card-sm py-4 text-white">
        <p className="truncate text-sm font-medium text-white/80">
          {img.title}
          {images.length > 1 && (
            <span className="ml-2 text-white/50">
              {index! + 1} / {images.length}
            </span>
          )}
        </p>
        <button type="button" aria-label="Close" className={btn} onClick={() => onIndex(null)}>
          <X className="size-5" />
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-8 sm:px-20" onClick={() => onIndex(null)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={img.src}
          alt={img.title ?? ART_BY_SRC[img.src]?.alt ?? ""}
          className="max-h-full max-w-full animate-pop rounded-xl object-contain shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        />
        {images.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous image"
              className={cn(btn, "absolute left-4 top-1/2 -translate-y-1/2")}
              onClick={(e) => {
                e.stopPropagation();
                go(-1);
              }}
            >
              <ChevronLeft className="size-6" />
            </button>
            <button
              type="button"
              aria-label="Next image"
              className={cn(btn, "absolute right-4 top-1/2 -translate-y-1/2")}
              onClick={(e) => {
                e.stopPropagation();
                go(1);
              }}
            >
              <ChevronRight className="size-6" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
