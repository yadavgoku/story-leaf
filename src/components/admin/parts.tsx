"use client";

import Link from "next/link";
import { Fragment, useMemo, type ReactNode } from "react";
import { BookOpen, FileText, MessageCircle, Send, ShieldCheck, TrendingDown, TrendingUp, UserPlus } from "lucide-react";
import { Art, Avatar } from "@/components/Art";
import { useDemo } from "@/lib/store";
import type { AdminEvent, AvatarSpec, ModStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

/* ---------- moderation items: one shape for projects, illustrators and authors ---------- */

export type ModKind = "project" | "illustrator" | "author";

export interface ModItem {
  kind: ModKind;
  id: string;
  name: string;
  status: ModStatus;
  /** Submitted (projects) or joined (profiles) */
  at: string;
  href?: string;
  cover?: { src: string; position?: string };
  avatar?: AvatarSpec;
  /** Short facts shown under the name */
  meta: string[];
  excerpt?: string;
  /** Portfolio thumbnails (illustrators) */
  shots?: string[];
  /** Who gets the email */
  owner: string;
}

const newestFirst = (a: ModItem, b: ModItem) => b.at.localeCompare(a.at);

/** Every project and profile as a moderation item, newest first. */
export function useModItems(): Record<ModKind, ModItem[]> {
  const projects = useDemo((s) => s.projects);
  const authors = useDemo((s) => s.authors);
  const illustrators = useDemo((s) => s.illustrators);
  return useMemo(
    () => ({
      project: projects
        .map((p): ModItem => {
          const a = authors.find((x) => x.id === p.authorId);
          return {
            kind: "project",
            id: p.id,
            name: p.title,
            status: p.status,
            at: p.createdAt,
            href: `/projects/${p.id}`,
            cover: { src: p.cover, position: p.coverPosition },
            meta: [a ? `by ${a.name}` : "Unknown author", p.genre, p.ageGroup],
            excerpt: p.concept,
            owner: a?.name ?? "the author",
          };
        })
        .sort(newestFirst),
      illustrator: illustrators
        .map(
          (i): ModItem => ({
            kind: "illustrator",
            id: i.id,
            name: i.displayName,
            status: i.status,
            at: i.joinedAt,
            href: `/illustrators/${i.id}`,
            avatar: i.avatar,
            meta: [
              ...(i.name !== i.displayName ? [i.name] : []),
              i.styles.length ? i.styles.join(", ") : "No styles yet",
              i.location || "Location not set",
            ],
            excerpt: i.bio,
            shots: i.portfolio.slice(0, 4).map((x) => x.src),
            owner: i.name,
          })
        )
        .sort(newestFirst),
      author: authors
        .map(
          (a): ModItem => ({
            kind: "author",
            id: a.id,
            name: a.name,
            status: a.status,
            at: a.joinedAt,
            avatar: a.avatar,
            meta: [a.location || "Location not set", a.email],
            excerpt: a.bio,
            owner: a.name,
          })
        )
        .sort(newestFirst),
    }),
    [projects, authors, illustrators]
  );
}

/** Pending projects and profiles (drives the amber badge in the admin nav). */
export function usePendingCount() {
  const projects = useDemo((s) => s.projects);
  const authors = useDemo((s) => s.authors);
  const illustrators = useDemo((s) => s.illustrators);
  return useMemo(() => {
    const p = projects.filter((x) => x.status === "pending").length;
    const profiles =
      authors.filter((x) => x.status === "pending").length + illustrators.filter((x) => x.status === "pending").length;
    return { projects: p, profiles, total: p + profiles };
  }, [projects, authors, illustrators]);
}

export const KIND_LABEL: Record<ModKind, string> = { project: "Project", illustrator: "Illustrator", author: "Author" };

/** Thumbnail for a moderation item: the project cover or the person's avatar. */
export function ModThumb({ item, size = "md" }: { item: ModItem; size?: "sm" | "md" | "lg" }) {
  const px = { sm: 40, md: 48, lg: 56 }[size];
  if (item.cover)
    return (
      <span
        className="relative block shrink-0 overflow-hidden rounded-xl bg-canvas"
        style={{ width: Math.round(px * 1.33), height: px }}
      >
        <Art src={item.cover.src} position={item.cover.position} />
      </span>
    );
  return <Avatar spec={item.avatar} name={item.name} size={px} />;
}

/* ---------- KPI tiles ---------- */

/** +12% / −4% pill. Up is good for every metric on this page. */
export function DeltaPill({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="text-xs font-semibold text-muted">New</span>;
  const up = pct > 0;
  const flat = pct === 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
        flat ? "bg-sand text-ink-2" : up ? "bg-brand-50 text-brand-700" : "bg-red-50 text-red-700"
      )}
    >
      {!flat && (up ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />)}
      {up ? "+" : flat ? "±" : "−"}
      {Math.abs(pct)}%
    </span>
  );
}

/** 12 thin bars: earlier weeks in grey, the counted period in brand green. */
export function Sparkline({ values, highlight = 4, label }: { values: number[]; highlight?: number; label: string }) {
  const max = Math.max(1, ...values);
  return (
    <span className="flex h-9 items-end gap-[3px]" role="img" aria-label={label}>
      {values.map((v, k) => (
        <span
          key={k}
          className={cn("w-[5px] rounded-t-[2px]", k >= values.length - highlight ? "bg-brand-500" : "bg-line-strong")}
          style={{ height: `${Math.max(8, (v / max) * 100)}%` }}
        />
      ))}
    </span>
  );
}

export function KpiTile({
  label,
  period,
  value,
  visual,
  footer,
  detail,
  href,
}: {
  label: string;
  period: string;
  value: number;
  visual?: ReactNode;
  footer?: ReactNode;
  detail?: ReactNode;
  href?: string;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted">{label}</p>
        <p className="text-xs text-faint">{period}</p>
      </div>
      <div className="mt-3 flex h-9 items-end justify-between gap-3">
        <p className="text-stat font-bold leading-none tracking-tight text-ink">{value.toLocaleString("en-US")}</p>
        {visual}
      </div>
      {detail && <p className="mt-3 truncate text-meta text-ink-2">{detail}</p>}
      {footer && <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-meta text-muted">{footer}</div>}
    </>
  );
  const cls = "block rounded-2xl border border-line bg-linear-to-br to-white to-70% p-card-sm shadow-card odd:from-brand-100/80 even:from-honey-100";
  return href ? (
    <Link href={href} className={cn(cls, "transition duration-200 hover:-translate-y-0.5 hover:shadow-lift")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/* ---------- activity feed ---------- */

export const EVENT_META: Record<AdminEvent["kind"], { icon: ReactNode; tone: string; label: string }> = {
  signup: { icon: <UserPlus />, tone: "bg-sky-50 text-sky-700", label: "Sign-up" },
  project: { icon: <BookOpen />, tone: "bg-brand-50 text-brand-700", label: "Project" },
  application: { icon: <FileText />, tone: "bg-violet-50 text-violet-700", label: "Application" },
  invitation: { icon: <Send />, tone: "bg-rose-50 text-rose-600", label: "Invitation" },
  moderation: { icon: <ShieldCheck />, tone: "bg-sand text-ink-2", label: "Moderation" },
  message: { icon: <MessageCircle />, tone: "bg-indigo-50 text-indigo-600", label: "Message" },
};

/** Event text with people's names and “quoted titles” emphasised. */
export function EventText({ text, names }: { text: string; names: string[] }) {
  const pattern = useMemo(() => {
    const escaped = [...new Set(names)]
      .filter((n) => n.length > 2)
      .sort((a, b) => b.length - a.length)
      .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    return new RegExp(`(“[^”]*”${escaped.length ? "|" + escaped.join("|") : ""})`, "g");
  }, [names]);
  const parts = text.split(pattern);
  return (
    <>
      {parts.map((p, k) =>
        k % 2 === 1 ? (
          <span key={k} className="font-semibold text-ink">
            {p.startsWith("“") ? p.slice(1, -1) : p}
          </span>
        ) : (
          <Fragment key={k}>{p}</Fragment>
        )
      )}
    </>
  );
}
