"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Expand } from "lucide-react";
import { Art } from "@/components/Art";
import { ART, ART_BY_SRC } from "@/lib/art";
import type { PortfolioItem } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Two of the supplied artworks were painted for hero layouts and fade into a blank margin on the left.
 * In galleries and thumbnails we frame the painted part instead of showing the empty paper.
 */
const FRAMES: Record<string, { ratio: number; position: string }> = {
  [ART.hero.src]: { ratio: 1.4, position: "100% 50%" },
  [ART.booksCastle.src]: { ratio: 0.95, position: "100% 60%" },
};

/** object-position that keeps the painted part of an artwork in view (for cropped thumbnails). */
export function artPosition(src: string): string | undefined {
  return FRAMES[src]?.position;
}

/** Aspect ratios of portfolio images: known for the sample art, measured for uploads. */
function useRatios(srcs: string[]) {
  const [measured, setMeasured] = useState<Record<string, number>>({});
  const key = srcs.join("|");
  useEffect(() => {
    let alive = true;
    for (const src of key.split("|")) {
      if (!src || FRAMES[src] || ART_BY_SRC[src] || measured[src]) continue;
      const img = new Image();
      img.onload = () => {
        if (!alive || !img.naturalWidth || !img.naturalHeight) return;
        setMeasured((m) => ({ ...m, [src]: img.naturalWidth / img.naturalHeight }));
      };
      img.src = src;
    }
    return () => {
      alive = false;
    };
    // `measured` is read only to skip work already done
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return (src: string) => {
    const frame = FRAMES[src];
    if (frame) return frame.ratio;
    const meta = ART_BY_SRC[src];
    if (meta) return meta.w / meta.h;
    return measured[src] ?? 4 / 3;
  };
}

type Row = { items: number[]; height: number; justified: boolean };

/**
 * Justified rows: every row has one height and every image keeps its own aspect ratio,
 * so nothing is cropped. Greedy fill, closing each row at the height nearest the target.
 */
function layoutRows(ratios: number[], width: number, gap: number, target: number): Row[] {
  const rows: Row[] = [];
  const heightOf = (items: number[]) =>
    (width - gap * (items.length - 1)) / items.reduce((sum, k) => sum + ratios[k], 0);
  let row: number[] = [];
  for (let k = 0; k < ratios.length; k++) {
    row.push(k);
    const h = heightOf(row);
    if (h > target) continue;
    if (row.length > 1) {
      const without = row.slice(0, -1);
      const hWithout = heightOf(without);
      if (Math.abs(hWithout - target) < Math.abs(h - target)) {
        rows.push({ items: without, height: hWithout, justified: true });
        row = [k];
        const alone = heightOf(row);
        if (alone <= target) {
          rows.push({ items: row, height: alone, justified: true });
          row = [];
        }
        continue;
      }
    }
    rows.push({ items: row, height: h, justified: true });
    row = [];
  }
  if (row.length) {
    const h = heightOf(row);
    const max = target * 1.35;
    rows.push(h <= max ? { items: row, height: h, justified: true } : { items: row, height: max, justified: false });
  }
  return rows;
}

/**
 * Portfolio gallery (design reference: illustrator profile). Artwork at its natural aspect ratio
 * in equal-height rows, titles on hover, click to open full size.
 */
export function PortfolioGallery({
  items,
  onOpen,
  targetHeight = 250,
  className,
}: {
  items: PortfolioItem[];
  onOpen: (index: number) => void;
  targetHeight?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const ratioOf = useRatios(items.map((i) => i.src));

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(Math.floor(el.getBoundingClientRect().width));
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w) setWidth(Math.floor(w));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const ratios = items.map((i) => ratioOf(i.src));
  const ratioKey = ratios.map((r) => r.toFixed(3)).join(",");
  const small = width > 0 && width < 640;
  const gap = small ? 10 : 16;
  const target = small ? 210 : targetHeight;
  const rows = useMemo(
    () => (width ? layoutRows(ratioKey.split(",").map(Number), width, gap, target) : []),
    [ratioKey, width, gap, target]
  );

  return (
    <div ref={ref} className={cn("flex w-full flex-col", className)} style={{ gap }}>
      {rows.map((row, r) => (
        <div key={r} className="flex" style={{ gap, height: Math.round(row.height) }}>
          {row.items.map((k) => {
            const item = items[k];
            const ratio = ratios[k];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpen(k)}
                aria-label={`Open “${item.title}” full size`}
                className="group relative min-w-0 overflow-hidden rounded-xl bg-canvas animate-fade-in"
                style={
                  row.justified
                    ? { flexGrow: ratio, flexShrink: 1, flexBasis: 0 }
                    : { flex: "none", width: Math.round(ratio * row.height) }
                }
              >
                <Art
                  src={item.src}
                  alt={item.title}
                  position={FRAMES[item.src]?.position}
                  className="transition duration-500 ease-out group-hover:scale-[1.03]"
                />
                <span className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-black/5" />
                <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-linear-to-t from-black/65 via-black/25 to-transparent px-4 pb-3.5 pt-14 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100">
                  <span className="truncate text-left text-sm font-semibold text-white">{item.title}</span>
                  <Expand className="size-4 shrink-0 text-white/90" />
                </span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
