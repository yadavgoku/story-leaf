"use client";

import type { CSSProperties, ReactNode } from "react";
import { ART_BY_SRC } from "@/lib/art";
import type { AvatarSpec } from "@/lib/types";
import { cn, initials, swatch } from "@/lib/utils";

/**
 * Artwork that fills its parent. The parent must be `relative overflow-hidden` with a size
 * (e.g. `aspect-[16/10]` or `h-64`).
 */
export function Art({
  src,
  alt,
  className,
  position,
  eager,
}: {
  src: string;
  alt?: string;
  className?: string;
  /** CSS object-position, e.g. "70% 40%" */
  position?: string;
  eager?: boolean;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt ?? ART_BY_SRC[src]?.alt ?? ""}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      className={cn("absolute inset-0 size-full object-cover", className)}
      style={position ? { objectPosition: position } : undefined}
    />
  );
}

/** Style that zooms into a focal point of an artwork inside a square box. */
function cropStyle(w: number, h: number, fx = 0.5, fy = 0.5, zoom = 1): CSSProperties {
  const a = w / h;
  const W = zoom * Math.max(a, 1);
  const H = zoom * Math.max(1 / a, 1);
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const left = clamp(0.5 - fx * W, 1 - W, 0);
  const top = clamp(0.5 - fy * H, 1 - H, 0);
  return {
    position: "absolute",
    width: `${W * 100}%`,
    height: `${H * 100}%`,
    left: `${left * 100}%`,
    top: `${top * 100}%`,
    maxWidth: "none",
    objectFit: "cover",
  };
}

/**
 * Round avatar: a crop of an artwork, an uploaded picture, or initials.
 * `badge` renders at the bottom-right outside the clipped circle (e.g. a verified tick).
 */
export function Avatar({
  spec,
  name,
  size = 40,
  className,
  ring,
  badge,
}: {
  spec?: AvatarSpec;
  name: string;
  size?: number;
  className?: string;
  ring?: boolean;
  badge?: ReactNode;
}) {
  const meta = spec?.src ? ART_BY_SRC[spec.src] : undefined;
  let inner: ReactNode;
  if (spec?.src) {
    inner = (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={spec.src}
        alt=""
        draggable={false}
        className={meta ? undefined : "absolute inset-0 size-full object-cover"}
        style={meta ? cropStyle(meta.w, meta.h, spec.fx, spec.fy, spec.zoom) : undefined}
      />
    );
  } else {
    inner = (
      <span className="font-semibold text-ink-2" style={{ fontSize: Math.max(11, size * 0.36) }}>
        {spec?.initials ?? initials(name)}
      </span>
    );
  }
  return (
    <span className={cn("relative inline-flex shrink-0", className)} style={{ width: size, height: size }}>
      <span
        role="img"
        aria-label={name}
        className={cn(
          "relative flex size-full items-center justify-center overflow-hidden rounded-full",
          ring && "ring-4 ring-white"
        )}
        style={{ background: spec?.src ? "#eef1ee" : spec?.color ?? swatch(name) }}
      >
        {inner}
      </span>
      {badge && <span className="absolute -bottom-0.5 -right-0.5">{badge}</span>}
    </span>
  );
}
