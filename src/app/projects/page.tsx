"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowDownUp, Check, Mail, PenLine, Plus, Search, SearchX, ShieldCheck, X } from "lucide-react";
import { ProjectCard } from "@/components/cards";
import { FilterMenu, FilterPill } from "@/components/FilterMenu";
import { Button, ButtonLink, EmptyState, PageHeader, Select } from "@/components/ui";
import { BUDGET_RANGES, DEADLINE_RANGES } from "@/lib/data";
import { useDemo, useMe } from "@/lib/store";
import type { Project } from "@/lib/types";
import { cn, daysUntil, getQueryParam, usePageTitle } from "@/lib/utils";

type SortKey = "newest" | "deadline" | "budget";

const SORTS: { id: SortKey; label: string }[] = [
  { id: "newest", label: "Newest" },
  { id: "deadline", label: "Deadline soonest" },
  { id: "budget", label: "Budget: high to low" },
];

const SORTERS: Record<SortKey, (a: Project, b: Project) => number> = {
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  deadline: (a, b) => a.deadline.localeCompare(b.deadline),
  budget: (a, b) => b.budgetMax - a.budgetMax || b.budgetMin - a.budgetMin,
};

type Flag = { label: string; icon: ReactNode; tone: "brand" | "ink" };

export default function ProjectsPage() {
  usePageTitle("Book Projects");
  const { role, userId } = useMe();
  const projects = useDemo((s) => s.projects);
  const authors = useDemo((s) => s.authors);
  const taxonomy = useDemo((s) => s.taxonomy);
  const applications = useDemo((s) => s.applications);
  const invitations = useDemo((s) => s.invitations);

  const [q, setQ] = useState(() => getQueryParam("q") ?? "");
  const [ages, setAges] = useState<string[]>([]);
  const [styles, setStyles] = useState<string[]>([]);
  const [genres, setGenres] = useState<string[]>([]);
  const [budgets, setBudgets] = useState<string[]>([]);
  const [deadline, setDeadline] = useState<string[]>([]);
  const [sort, setSort] = useState<SortKey>("newest");

  const filtered = ages.length + styles.length + genres.length + budgets.length + deadline.length > 0 || q.trim() !== "";
  const clearAll = (nextQuery = "") => {
    setAges([]);
    setStyles([]);
    setGenres([]);
    setBudgets([]);
    setDeadline([]);
    setQ(nextQuery);
  };

  // The navbar search links here with ?q=…, and Next keeps this page mounted when only the query
  // changes, so check the URL after each render and start a fresh search when it differs.
  const seenQ = useRef(getQueryParam("q"));
  useEffect(() => {
    const next = getQueryParam("q");
    if (next !== seenQ.current) {
      seenQ.current = next;
      clearAll(next ?? "");
    }
  });

  /** Live projects, plus the signed-in author's own projects that are waiting for review or hidden. */
  const visible = useMemo(
    () =>
      projects.filter(
        (p) => p.status === "approved" || (role === "author" && p.authorId === userId && p.status !== "removed")
      ),
    [projects, role, userId]
  );

  const results = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const ranges = BUDGET_RANGES.filter((b) => budgets.includes(b.id));
    const within = DEADLINE_RANGES.find((d) => d.id === deadline[0])?.days;
    const list = visible.filter((p) => {
      if (ages.length && !ages.includes(p.ageGroup)) return false;
      if (styles.length && !styles.includes(p.style)) return false;
      if (genres.length && !genres.includes(p.genre)) return false;
      if (ranges.length && !ranges.some((r) => p.budgetMin <= r.max && p.budgetMax >= r.min)) return false;
      if (within != null && daysUntil(p.deadline) > within) return false;
      if (words.length) {
        const author = authors.find((a) => a.id === p.authorId)?.name ?? "";
        const hay = [p.title, p.concept, p.genre, p.style, p.ageGroup, author].join(" ").toLowerCase();
        if (!words.every((w) => hay.includes(w))) return false;
      }
      return true;
    });
    return list.sort(SORTERS[sort]);
  }, [visible, q, ages, styles, genres, budgets, deadline, sort, authors]);

  /** Small labels on cards: what the signed-in user has to do with each project. */
  const flags = useMemo(() => {
    const m = new Map<string, Flag>();
    if (role === "author" && userId) {
      for (const p of visible)
        if (p.authorId === userId) m.set(p.id, { label: "Your project", icon: <PenLine className="size-3.5" />, tone: "ink" });
    }
    if (role === "illustrator" && userId) {
      for (const i of invitations)
        if (i.illustratorId === userId && i.status !== "declined")
          m.set(i.projectId, { label: "Invited", icon: <Mail className="size-3.5" />, tone: "brand" });
      for (const a of applications)
        if (a.illustratorId === userId)
          m.set(a.projectId, { label: "Applied", icon: <Check className="size-3.5" strokeWidth={3} />, tone: "brand" });
    }
    return m;
  }, [role, userId, visible, invitations, applications]);

  const opts = (list: string[]) => list.map((v) => ({ value: v, label: v }));
  const canPost = role === "author" || role === "visitor";
  const inReview = useMemo(() => projects.filter((p) => p.status === "pending").length, [projects]);

  return (
    <div className="page pb-24 pt-page">
      <PageHeader
        className="sm:items-start"
        title="Book Projects"
        subtitle="Discover inspiring projects from authors around the world."
        actions={
          canPost ? (
            <ButtonLink href={role === "author" ? "/projects/new" : "/signup?role=author"}>
              <Plus className="size-4" strokeWidth={2.5} />
              Post a Project
            </ButtonLink>
          ) : role === "admin" ? (
            <ButtonLink href="/admin/moderation" variant="secondary">
              <ShieldCheck className="size-4" />
              Review Queue
              {inReview > 0 && (
                <span className="rounded-full bg-amber-100 px-1.5 py-px text-[11px] font-bold text-amber-800">
                  {inReview}
                </span>
              )}
            </ButtonLink>
          ) : undefined
        }
      />

      {/*
        Filters. Phones: search, a sideways-scrolling chip row, then count + sort.
        From `sm`: the chips get a row of their own (labels grow as filters are picked),
        with count, search and sort in a results bar under them.
      */}
      <div
        className={cn(
          "relative mt-7 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-4",
          "[grid-template-areas:'search_search'_'chips_chips'_'count_sort']",
          "sm:mt-8 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-y-5 sm:[grid-template-areas:'chips_chips_chips'_'count_search_sort']"
        )}
      >
        <div className="-mx-5 [grid-area:chips] sm:mx-0">
          {/* Below `sm` the chip row scrolls sideways, so the menus anchor to the filter bar instead of the chip. */}
          <div className="no-scrollbar flex gap-2 overflow-x-auto px-card-sm py-0.5 max-sm:[&>div]:static sm:flex-wrap sm:overflow-visible sm:px-0">
            <FilterPill active={!filtered} onClick={() => clearAll()}>
              All
            </FilterPill>
            <FilterMenu label="Age Group" options={opts(taxonomy.ageGroups)} value={ages} onChange={setAges} multiple />
            <FilterMenu label="Style" options={opts(taxonomy.styles)} value={styles} onChange={setStyles} multiple />
            <FilterMenu label="Genre" options={opts(taxonomy.genres)} value={genres} onChange={setGenres} multiple />
            <FilterMenu
              label="Budget"
              options={BUDGET_RANGES.map((b) => ({ value: b.id, label: b.label }))}
              value={budgets}
              onChange={setBudgets}
              multiple
            />
            <FilterMenu
              label="Deadline"
              options={DEADLINE_RANGES.map((d) => ({ value: d.id, label: d.label }))}
              value={deadline}
              onChange={setDeadline}
            />
          </div>
        </div>

        <div className="relative [grid-area:search] sm:w-56 md:w-64 lg:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search projects"
            aria-label="Search projects"
            className="h-10 w-full rounded-full border border-line-strong bg-white pl-10 pr-9 text-sm text-ink shadow-[0_1px_2px_rgb(16_24_40/0.05)] transition-[border-color,box-shadow] placeholder:text-faint focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100 [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQ("")}
              className="absolute right-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-canvas hover:text-ink"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="relative [grid-area:sort]">
          <ArrowDownUp className="pointer-events-none absolute left-3.5 top-1/2 z-10 size-4 -translate-y-1/2 text-muted" />
          <Select
            aria-label="Sort projects"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="h-10 w-auto rounded-full pl-9 pr-9 text-meta font-semibold text-ink-2"
          >
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex min-w-0 items-center gap-3 whitespace-nowrap [grid-area:count]">
          <p className="text-sm text-muted" aria-live="polite">
            <span className="font-semibold text-ink">{results.length}</span> {results.length === 1 ? "project" : "projects"}
            {filtered && <span className="hidden lg:inline"> {results.length === 1 ? "matches" : "match"} your filters</span>}
          </p>
          {filtered && (
            <button type="button" onClick={() => clearAll()} className="text-sm font-semibold text-brand-700 hover:underline">
              Clear all
            </button>
          )}
        </div>
      </div>

      {results.length > 0 ? (
        <div className="mt-6 grid grid-cols-2 gap-grid lg:grid-cols-3 2xl:grid-cols-4 min-[2100px]:grid-cols-5">
          {results.map((p, i) => {
            const flag = flags.get(p.id);
            return (
              <div
                key={p.id}
                className="group/card relative animate-fade-up"
                style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
              >
                <ProjectCard project={p} showStatus={role === "author" && p.authorId === userId} className="h-full" />
                {flag && (
                  <span
                    className={cn(
                      "pointer-events-none absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm transition duration-200 group-hover/card:-translate-y-0.5",
                      flag.tone === "brand" ? "bg-brand-600 text-white" : "bg-white/95 text-ink"
                    )}
                  >
                    {flag.icon}
                    {flag.label}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          className="mt-6 py-16"
          icon={<SearchX />}
          title={visible.length ? "No projects match your filters" : "No projects yet"}
          text={
            visible.length
              ? "Try another style, age group or budget, or clear the filters to see every open project."
              : "New book projects appear here as soon as an admin approves them."
          }
          action={
            visible.length ? (
              <Button variant="secondary" onClick={() => clearAll()}>
                Clear filters
              </Button>
            ) : role === "author" ? (
              <ButtonLink href="/projects/new">
                <Plus className="size-4" /> Post a Project
              </ButtonLink>
            ) : undefined
          }
        />
      )}
    </div>
  );
}
