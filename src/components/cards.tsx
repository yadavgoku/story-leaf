"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays, Heart, MapPin } from "lucide-react";
import { Art, Avatar } from "@/components/Art";
import { Badge, Button, ButtonLink, StatusBadge, Tag } from "@/components/ui";
import { useDemo, useFavourites } from "@/lib/store";
import type { Illustrator, Project } from "@/lib/types";
import { availabilityOf, budgetLabel, cn, rateLabel, shortDate } from "@/lib/utils";

/* ---------- Heart / favourite ---------- */

export function HeartButton({
  active,
  count,
  onClick,
  className,
  size = "md",
}: {
  active: boolean;
  count?: number;
  onClick: () => void;
  className?: string;
  size?: "md" | "lg";
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={active ? "Remove from favourites" : "Save to favourites"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
      className={cn(
        "relative z-10 inline-flex items-center gap-1.5 rounded-full text-sm font-medium text-muted transition-colors hover:text-rose-600",
        size === "lg" ? "h-10 px-3" : "-ml-1.5 h-8 px-1.5",
        className
      )}
    >
      <Heart
        className={cn(size === "lg" ? "size-5" : "size-[18px]", "text-rose-500 transition-transform active:scale-90", active && "fill-rose-500")}
        strokeWidth={2}
      />
      {count != null && <span>{count}</span>}
    </button>
  );
}

export function AvailabilityBadge({ illustrator, short }: { illustrator: Illustrator; short?: boolean }) {
  const a = availabilityOf(illustrator);
  return (
    <Badge tone={a.tone} dot>
      {short ? a.short : a.label}
    </Badge>
  );
}

/* ---------- Project card (design reference: "Book Projects") ---------- */

export function ProjectCard({
  project,
  showStatus,
  className,
}: {
  project: Project;
  /** Show the moderation status badge when it isn't live (for owners and admins) */
  showStatus?: boolean;
  className?: string;
}) {
  const favs = useFavourites();
  const toggle = useDemo((s) => s.toggleFavourite);
  const saved = favs.projects.includes(project.id);
  const href = `/projects/${project.id}`;
  return (
    <article
      className={cn(
        "@container group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-lift",
        className
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-canvas @3xs:aspect-[16/10]">
        <Art
          src={project.cover}
          position={project.coverPosition}
          className="transition duration-500 ease-out group-hover:scale-[1.04]"
        />
        {showStatus && project.status !== "approved" && (
          <StatusBadge status={project.status} className="absolute left-2 top-2 bg-white/95 shadow-sm @3xs:left-3 @3xs:top-3" />
        )}
      </div>
      <div className="flex flex-1 flex-col px-3 pb-2 pt-2.5 @3xs:px-4 @3xs:pb-3 @3xs:pt-3.5">
        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-ink @3xs:text-lead">
          <Link href={href} className="outline-none after:absolute after:inset-0 after:content-['']">
            {project.title}
          </Link>
        </h3>
        <p className="mt-0.5 truncate text-xs text-muted @3xs:mt-1 @3xs:text-meta">
          {project.ageGroup} · {project.genre}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs @3xs:mt-3 @3xs:gap-x-4 @3xs:text-sm">
          <span className="font-bold text-ink">{budgetLabel(project.budgetMin, project.budgetMax)}</span>
          <span className="inline-flex items-center gap-1.5 text-muted">
            <CalendarDays className="size-3.5 @3xs:size-4" />
            {shortDate(project.deadline)}
          </span>
        </div>
        <div className="mt-auto flex items-center justify-between pt-1.5 @3xs:pt-3">
          <HeartButton active={saved} count={project.saves} onClick={() => toggle("projects", project.id)} />
          <span className="hidden items-center gap-1 text-meta font-semibold text-brand-700 transition-transform group-hover:translate-x-0.5 @3xs:inline-flex">
            View Details <ArrowRight className="size-4" />
          </span>
        </div>
      </div>
    </article>
  );
}

/* ---------- Illustrator card ---------- */

export function IllustratorCard({
  illustrator: i,
  onInvite,
  className,
}: {
  illustrator: Illustrator;
  /** When given, shows an "Invite" button (authors) */
  onInvite?: (i: Illustrator) => void;
  className?: string;
}) {
  const favs = useFavourites();
  const toggle = useDemo((s) => s.toggleFavourite);
  const saved = favs.illustrators.includes(i.id);
  const href = `/illustrators/${i.id}`;
  const shots = i.portfolio.slice(0, 3);
  const tags = [...i.styles, ...i.genres];
  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-lift",
        className
      )}
    >
      <Link href={href} className="grid aspect-[16/9] grid-cols-3 grid-rows-2 gap-0.5 bg-white" aria-label={`${i.displayName} portfolio`}>
        {shots.map((s, k) => (
          <div key={s.id} className={cn("relative overflow-hidden bg-canvas", k === 0 ? "col-span-2 row-span-2" : "")}>
            <Art src={s.src} alt={s.title} className="transition duration-500 ease-out group-hover:scale-[1.04]" />
          </div>
        ))}
        {shots.length < 3 &&
          Array.from({ length: 3 - shots.length }).map((_, k) => <div key={`empty-${k}`} className="bg-canvas" />)}
      </Link>
      <div className="flex flex-1 flex-col px-4 pb-4">
        <div className="-mt-7 flex items-end justify-between">
          <Avatar spec={i.avatar} name={i.displayName} size={56} ring />
          <HeartButton active={saved} onClick={() => toggle("illustrators", i.id)} className="mb-0.5 mr-[-6px]" />
        </div>
        <h3 className="mt-2 text-lead font-bold leading-snug text-ink">
          <Link href={href} className="hover:text-brand-700">
            {i.displayName}
          </Link>
        </h3>
        <p className="mt-0.5 flex items-center gap-1 text-meta text-muted">
          {i.tagline}
          {i.location && (
            <>
              <span aria-hidden>·</span>
              <MapPin className="size-3.5 shrink-0" />
              <span className="truncate">{i.location.split(",")[0]}</span>
            </>
          )}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {tags.slice(0, 3).map((t) => (
            <Tag key={t}>{t}</Tag>
          ))}
          {tags.length > 3 && <Tag>+{tags.length - 3}</Tag>}
        </div>
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink">{rateLabel(i.rateMin, i.rateMax)}</p>
            <div className="mt-1">
              <AvailabilityBadge illustrator={i} short />
            </div>
          </div>
          {onInvite ? (
            <Button size="sm" onClick={() => onInvite(i)}>
              Invite
            </Button>
          ) : (
            <ButtonLink href={href} size="sm" variant="secondary">
              View profile
            </ButtonLink>
          )}
        </div>
      </div>
    </article>
  );
}
