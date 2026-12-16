"use client";

import type { ReactNode } from "react";
import { Art } from "@/components/Art";
import { cn } from "@/lib/utils";

/**
 * Split layout for sign in / sign up: the form on the left, a tall artwork panel on the right
 * (the panel is hidden on phones).
 */
export function AuthSplit({ children, aside }: { children: ReactNode; aside: ReactNode }) {
  return (
    <div className="page grid gap-10 pb-24 pt-page lg:min-h-[min(calc(100dvh-4rem),900px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14 xl:gap-20">
      <div className="flex flex-col lg:justify-center lg:py-4">
        <div className="mx-auto w-full max-w-[440px] animate-fade-up">{children}</div>
      </div>
      <div className="hidden lg:block">{aside}</div>
    </div>
  );
}

export interface Slide {
  src: string;
  /** CSS object-position */
  position?: string;
}

/**
 * Tall rounded artwork panel. Several slides can be stacked: the active one fades in,
 * so switching roles on sign up swaps the art smoothly.
 */
export function ArtPanel({
  slides,
  active,
  children,
  className,
}: {
  slides: Slide[];
  active: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative h-full min-h-[600px] overflow-hidden rounded-3xl bg-canvas shadow-lift lg:sticky lg:top-24 lg:max-h-[calc(100dvh-8.5rem)]",
        className
      )}
    >
      {slides.map((s) => (
        <Art
          key={s.src}
          src={s.src}
          position={s.position}
          eager
          className={cn(
            "transition-[opacity,transform] duration-700 ease-out",
            s.src === active ? "scale-100 opacity-100" : "scale-[1.03] opacity-0"
          )}
        />
      ))}
      <div className="absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-black/60 via-black/20 to-transparent" />
      {children && <div className="absolute inset-x-7 bottom-7 text-white xl:inset-x-9 xl:bottom-9">{children}</div>}
    </div>
  );
}

/** Divider with a label in the middle: ——— or try a demo account ——— */
export function LabelDivider({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 text-meta font-medium text-faint", className)}>
      <span className="h-px flex-1 bg-line" />
      {children}
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}
