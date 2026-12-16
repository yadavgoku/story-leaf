"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, BookOpen, Palette, PenLine, UsersRound, type LucideIcon } from "lucide-react";
import { Art } from "@/components/Art";
import { IllustratorCard, ProjectCard } from "@/components/cards";
import { ButtonLink, EmptyState } from "@/components/ui";
import { ART } from "@/lib/art";
import { useDemo, useMe } from "@/lib/store";
import type { Illustrator, Role } from "@/lib/types";
import { cn } from "@/lib/utils";

/* ---------- shared ---------- */

function SectionHeader({
  title,
  text,
  link,
}: {
  title: string;
  text: string;
  link: { href: string; label: string };
}) {
  return (
    <div className="flex items-end justify-between gap-6">
      <div className="min-w-0">
        <h2 className="text-section font-bold tracking-tight text-ink">{title}</h2>
        <p className="mt-1.5 text-body text-muted">{text}</p>
      </div>
      <Link
        href={link.href}
        className="group hidden shrink-0 items-center gap-1.5 pb-1 text-sm font-semibold text-brand-700 hover:text-brand-800 sm:inline-flex"
      >
        {link.label}
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </div>
  );
}

/** Cards scroll sideways on phones (with a peek of the next card) and sit in a grid from sm up. */
const rail =
  "no-scrollbar -mx-5 mt-6 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-5 pt-1 sm:mx-0 sm:mt-7 sm:grid sm:snap-none sm:overflow-visible sm:px-0 sm:pb-0 lg:gap-6";
const railItem = "w-[68%] shrink-0 snap-start sm:w-auto";

/* ---------- Fresh book projects ---------- */

export function FreshProjects() {
  const projects = useDemo((s) => s.projects);
  const latest = useMemo(
    () =>
      projects
        .filter((p) => p.status === "approved")
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 4),
    [projects]
  );
  return (
    <section className="page mt-section">
      <SectionHeader
        title="Fresh book projects"
        text="New picture books from authors looking for an illustrator."
        link={{ href: "/projects", label: "View all projects" }}
      />
      {latest.length ? (
        <div className={cn(rail, "sm:grid-cols-2 lg:grid-cols-4")}>
          {latest.map((p) => (
            <ProjectCard key={p.id} project={p} className={railItem} />
          ))}
        </div>
      ) : (
        <EmptyState
          className="mt-7"
          icon={<BookOpen />}
          title="No live projects right now"
          text="New book projects appear here as soon as an admin approves them."
        />
      )}
      <ButtonLink href="/projects" variant="secondary" className="mt-3 w-full sm:hidden">
        View all projects
      </ButtonLink>
    </section>
  );
}

/* ---------- Illustrators to discover ---------- */

/** Picks illustrators whose first three portfolio pieces overlap the least, so the row shows varied artwork. */
function pickVaried(list: Illustrator[], n: number) {
  const pool = list.filter((i) => i.portfolio.length > 0);
  const used = new Set<string>();
  const out: Illustrator[] = [];
  while (out.length < n && pool.length) {
    let best = 0;
    let bestScore = Infinity;
    pool.forEach((i, k) => {
      const score = i.portfolio.slice(0, 3).filter((p) => used.has(p.src)).length;
      if (score < bestScore) {
        best = k;
        bestScore = score;
      }
    });
    const [chosen] = pool.splice(best, 1);
    chosen!.portfolio.slice(0, 3).forEach((p) => used.add(p.src));
    out.push(chosen!);
  }
  return out;
}

export function IllustratorsToDiscover() {
  const illustrators = useDemo((s) => s.illustrators);
  const userId = useDemo((s) => s.userId);
  const picks = useMemo(
    () => pickVaried(illustrators.filter((i) => i.status === "approved" && i.id !== userId), 3),
    [illustrators, userId]
  );
  return (
    <section className="page mt-section">
      <SectionHeader
        title="Illustrators to discover"
        text="Browse portfolios by style, availability and price per page."
        link={{ href: "/illustrators", label: "Browse all illustrators" }}
      />
      {picks.length ? (
        <div className={cn(rail, "sm:grid-cols-2 lg:grid-cols-3")}>
          {picks.map((i, k) => (
            <IllustratorCard key={i.id} illustrator={i} className={cn(railItem, k === 2 && "sm:hidden lg:flex")} />
          ))}
        </div>
      ) : (
        <EmptyState
          className="mt-7"
          icon={<UsersRound />}
          title="No illustrators to show yet"
          text="Approved illustrator profiles will appear here."
        />
      )}
      <ButtonLink href="/illustrators" variant="secondary" className="mt-3 w-full sm:hidden">
        Browse all illustrators
      </ButtonLink>
    </section>
  );
}

/* ---------- How it works ---------- */

const LINKS: Record<Role, { author: [string, string]; illustrator: [string, string] }> = {
  visitor: {
    author: ["Get started as an author", "/signup?role=author"],
    illustrator: ["Create your illustrator profile", "/signup?role=illustrator"],
  },
  author: {
    author: ["Post a project", "/projects/new"],
    illustrator: ["Browse illustrators", "/illustrators"],
  },
  illustrator: {
    author: ["See open book projects", "/projects"],
    illustrator: ["Edit your profile and portfolio", "/profile"],
  },
  admin: {
    author: ["Review new projects", "/admin/moderation"],
    illustrator: ["Review new profiles", "/admin/moderation"],
  },
};

const FLOWS: {
  key: "author" | "illustrator";
  icon: LucideIcon;
  title: string;
  text: string;
  steps: [string, string][];
}[] = [
  {
    key: "author",
    icon: PenLine,
    title: "For authors",
    text: "Find the illustrator who sees your story the way you do.",
    steps: [
      ["Post your project", "Share your concept, age group, illustration style, budget range and deadline."],
      [
        "Invite illustrators or review applications",
        "Search by style, availability and price, or let illustrators come to you.",
      ],
      [
        "Chat and share sketches in one place",
        "Every project has its own conversation, with image attachments and email alerts.",
      ],
    ],
  },
  {
    key: "illustrator",
    icon: Palette,
    title: "For illustrators",
    text: "Get your portfolio in front of authors with books to make.",
    steps: [
      ["Build your profile and portfolio", "Add your style tags, rate per page and availability, then upload your best work."],
      ["Apply or accept invitations", "Browse open book projects and apply, or answer when an author invites you."],
      ["Chat and share your work", "Send sketches and finished pages in the project conversation."],
    ],
  },
];

export function HowItWorks() {
  const { role, isVisitor } = useMe();
  const links = LINKS[isVisitor ? "visitor" : role];
  return (
    <section id="how-it-works" className="mt-section scroll-mt-20 bg-linear-to-b from-honey-100/70 via-honey-50/60 to-brand-50/80 py-section">
      <div className="page">
        <div className="mx-auto max-w-xl text-center">
          <h2 className="text-title font-bold tracking-tight text-ink">How it works</h2>
          <p className="mt-2 text-body leading-relaxed text-muted sm:text-base">
            Authors post projects, illustrators apply or get invited, and the whole conversation stays with the project.
          </p>
        </div>
        <div className="mt-10 grid gap-5 sm:mt-12 md:grid-cols-2 lg:gap-6">
          {FLOWS.map(({ key, icon: Icon, title, text, steps }) => {
            const [label, href] = links[key];
            return (
              <article key={key} className="flex flex-col rounded-2xl border border-line bg-white p-card shadow-card sm:p-8">
                <div className="flex items-center gap-4">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                    <Icon className="size-6" strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold text-ink">{title}</h3>
                    <p className="mt-0.5 text-sm text-muted">{text}</p>
                  </div>
                </div>
                <ol className="mt-7 flex-1">
                  {steps.map(([t, d], n) => (
                    <li key={t} className="relative flex gap-4 pb-7 last:pb-0">
                      {n < steps.length - 1 && (
                        <span aria-hidden className="absolute bottom-1.5 left-[17px] top-11 w-0.5 rounded-full bg-brand-100" />
                      )}
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white shadow-[0_0_0_4px_var(--color-brand-50)]">
                        {n + 1}
                      </span>
                      <div className="min-w-0 pt-1.5">
                        <p className="text-body font-semibold leading-snug text-ink">{t}</p>
                        <p className="mt-1 text-sm leading-relaxed text-muted">{d}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <div className="mt-7 border-t border-line pt-5">
                  <Link
                    href={href}
                    className="group inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
                  >
                    {label}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------- Closing call to action ---------- */

const CTA: Record<Role, { text: string; primary: [string, string]; secondary: [string, string] }> = {
  visitor: {
    text: "Join as an author to find the illustrator for your story, or as an illustrator to find your next book.",
    primary: ["Sign Up as an Author", "/signup?role=author"],
    secondary: ["Join as an Illustrator", "/signup?role=illustrator"],
  },
  author: {
    text: "Post your next book project, then invite the illustrators whose work you love.",
    primary: ["Post a Project", "/projects/new"],
    secondary: ["Browse Illustrators", "/illustrators"],
  },
  illustrator: {
    text: "Find a project that fits your style, apply with a few samples and start the conversation.",
    primary: ["Browse Projects", "/projects"],
    secondary: ["Update Portfolio", "/profile"],
  },
  admin: {
    text: "Review new profiles and projects, and keep the lists of styles, genres and age groups up to date.",
    primary: ["Open Admin", "/admin"],
    secondary: ["Review Queue", "/admin/moderation"],
  },
};

export function ClosingCta() {
  const { role, isVisitor } = useMe();
  const c = CTA[isVisitor ? "visitor" : role];
  return (
    <section className="page mt-section">
      <div className="relative overflow-hidden rounded-3xl border border-honey-200/70 bg-linear-to-r from-honey-200/80 via-honey-50 to-honey-100 shadow-card lg:flex lg:min-h-[440px] lg:items-center">
        {/* Phones & tablets: the art on top. Cropped so the stack of books stays whole. */}
        <div className="relative aspect-[4/3] overflow-hidden sm:aspect-[16/10] lg:hidden">
          <Art src={ART.booksCastle.src} className="object-[72%_50%] sm:object-[30%_50%]" />
          <div className="absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-honey-100 to-transparent" />
        </div>
        {/* Desktop: the art pinned right. Its paper-white side (#f9f8f4) matches bg-canvas, so the text sits on it without a seam. */}
        <div aria-hidden className="absolute inset-y-0 right-0 hidden aspect-[1344/756] h-full mix-blend-multiply [mask-image:linear-gradient(to_right,transparent,#000_45%)] lg:block">
          <Art src={ART.booksCastle.src} />
        </div>

        <div className="relative px-card pb-8 pt-2 sm:px-10 sm:pb-10 lg:max-w-[650px] lg:px-14 lg:py-16">
          <h2 className="text-balance text-title-xl font-bold leading-[1.1] tracking-tight text-ink">
            Every picture book starts with a conversation
          </h2>
          <p className="mt-4 max-w-[440px] text-body leading-relaxed text-ink-2 sm:text-base">{c.text}</p>
          <div className="mt-7 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap">
            <ButtonLink href={c.primary[1]} size="lg">
              {c.primary[0]}
              <ArrowRight className="size-[18px]" />
            </ButtonLink>
            <ButtonLink href={c.secondary[1]} size="lg" variant="secondary">
              {c.secondary[0]}
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
