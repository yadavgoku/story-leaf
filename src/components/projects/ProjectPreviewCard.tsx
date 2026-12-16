"use client";

import { ArrowRight, CalendarDays, Heart } from "lucide-react";
import { Art } from "@/components/Art";
import { cn, shortDate } from "@/lib/utils";

/**
 * A non-interactive copy of <ProjectCard> fed by the "Post a Book Project" form,
 * with soft placeholders for fields the author hasn't filled in yet.
 */
export function ProjectPreviewCard({
  title,
  ageGroup,
  genre,
  budget,
  deadline,
  cover,
  coverPosition,
  className,
}: {
  title: string;
  ageGroup: string;
  genre: string;
  /** e.g. "$1k – $2k" */
  budget?: string;
  /** ISO date */
  deadline?: string;
  cover: string;
  coverPosition?: string;
  className?: string;
}) {
  return (
    <article
      aria-label="Preview of your project card"
      className={cn(
        "pointer-events-none relative flex select-none flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-lift",
        className
      )}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-canvas">
        <Art src={cover} position={coverPosition} alt="" />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-ink-2 shadow-sm">
          <span className="size-1.5 rounded-full bg-amber-500" />
          Preview
        </span>
      </div>
      <div className="flex flex-1 flex-col px-4 pb-3 pt-3.5">
        <h3 className={cn("truncate text-lead font-bold leading-snug", title ? "text-ink" : "text-faint")}>
          {title || "Your book title"}
        </h3>
        <p className="mt-1 text-meta text-muted">
          <span className={cn(!ageGroup && "text-faint")}>{ageGroup || "Age group"}</span> ·{" "}
          <span className={cn(!genre && "text-faint")}>{genre || "Genre"}</span>
        </p>
        <div className="mt-3 flex items-center gap-4 text-sm">
          <span className={cn("font-bold", budget ? "text-ink" : "text-faint")}>{budget || "Budget"}</span>
          <span className={cn("inline-flex items-center gap-1.5", deadline ? "text-muted" : "text-faint")}>
            <CalendarDays className="size-4" />
            {deadline ? shortDate(deadline) : "Deadline"}
          </span>
        </div>
        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="-ml-1.5 inline-flex h-8 items-center gap-1.5 px-1.5 text-sm font-medium text-muted">
            <Heart className="size-[18px] text-rose-500" strokeWidth={2} />0
          </span>
          <span className="inline-flex items-center gap-1 text-meta font-semibold text-brand-700">
            View Details <ArrowRight className="size-4" />
          </span>
        </div>
      </div>
    </article>
  );
}
