"use client";

import { useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { ChevronDown, Heart, Search, SearchX, ShieldCheck, SlidersHorizontal, UserRoundPen, X } from "lucide-react";
import { IllustratorCard } from "@/components/cards";
import { FilterPill } from "@/components/FilterMenu";
import { InviteModal } from "@/components/illustrators/InviteModal";
import { Button, ButtonLink, Card, ChoiceChip, EmptyState, Input, Modal, PageHeader, Select } from "@/components/ui";
import { useDemo, useFavourites, useMe } from "@/lib/store";
import type { Illustrator, Taxonomy } from "@/lib/types";
import { cn, getQueryParam, usePageTitle } from "@/lib/utils";

/* ---------------- filters ---------------- */

type Avail = "any" | "now" | "30" | "60";
type Sort = "recommended" | "price-asc" | "price-desc" | "soonest";

interface Filters {
  styles: string[];
  genres: string[];
  ages: string[];
  avail: Avail;
  min: string;
  max: string;
}

const NO_FILTERS: Filters = { styles: [], genres: [], ages: [], avail: "any", min: "", max: "" };

const AVAIL_OPTIONS: { id: Avail; label: string }[] = [
  { id: "any", label: "Any time" },
  { id: "now", label: "Available now" },
  { id: "30", label: "Within 30 days" },
  { id: "60", label: "Within 60 days" },
];

const PRICE_PRESETS = [
  { label: "Up to $30", min: "", max: "30" },
  { label: "$30 – $50", min: "30", max: "50" },
  { label: "$50+", min: "50", max: "" },
];

const SORTS: { id: Sort; label: string }[] = [
  { id: "recommended", label: "Recommended" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "soonest", label: "Available soonest" },
];

/** Whole calendar days until the illustrator is free (0 = available now). */
function daysUntilFree(i: Illustrator) {
  if (i.availability === "available" || !i.availableFrom) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const free = new Date(i.availableFrom);
  free.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((free.getTime() - today.getTime()) / 86_400_000));
}

function matchesAvail(i: Illustrator, a: Avail) {
  if (a === "any") return true;
  if (a === "now") return i.availability === "available";
  return daysUntilFree(i) <= Number(a);
}

/** Rate ranges overlap: someone at $35–$60 matches a $50+ search. */
function matchesPrice(i: Illustrator, min: string, max: string) {
  const lo = min.trim() === "" ? null : Number(min);
  const hi = max.trim() === "" ? null : Number(max);
  if (lo !== null && !Number.isNaN(lo) && i.rateMax < lo) return false;
  if (hi !== null && !Number.isNaN(hi) && i.rateMin > hi) return false;
  return true;
}

function matchesQuery(i: Illustrator, q: string) {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return true;
  const hay = [i.displayName, i.name, i.tagline, i.location, i.bio, ...i.styles, ...i.genres, ...i.portfolio.map((p) => p.title)]
    .join(" ")
    .toLowerCase();
  return terms.every((t) => hay.includes(t));
}

function applyFilters(list: Illustrator[], f: Filters, q: string, skipAvail = false) {
  return list.filter(
    (i) =>
      (!f.styles.length || f.styles.some((s) => i.styles.includes(s))) &&
      (!f.genres.length || f.genres.some((g) => i.genres.includes(g))) &&
      (!f.ages.length || f.ages.some((a) => i.ageGroups.includes(a))) &&
      (skipAvail || matchesAvail(i, f.avail)) &&
      matchesPrice(i, f.min, f.max) &&
      matchesQuery(i, q)
  );
}

function sortList(list: Illustrator[], sort: Sort, myGenres: string[]) {
  const out = list.slice();
  if (sort === "price-asc") out.sort((a, b) => a.rateMin - b.rateMin || a.rateMax - b.rateMax);
  else if (sort === "price-desc") out.sort((a, b) => b.rateMax - a.rateMax || b.rateMin - a.rateMin);
  else if (sort === "soonest") out.sort((a, b) => daysUntilFree(a) - daysUntilFree(b) || a.rateMin - b.rateMin);
  else {
    // Recommended: free soonest first, then genres the author writes, then the fullest portfolios.
    const score = (i: Illustrator) =>
      (i.availability === "available" ? 20 : i.availability === "from" ? 10 : 0) +
      i.genres.filter((g) => myGenres.includes(g)).length * 3 +
      Math.min(i.portfolio.length, 8);
    out.sort((a, b) => score(b) - score(a));
  }
  return out;
}

const countActive = (f: Filters) =>
  f.styles.length + f.genres.length + f.ages.length + (f.avail !== "any" ? 1 : 0) + (f.min || f.max ? 1 : 0);

function priceLabel(min: string, max: string) {
  if (min && max) return `$${min} – $${max} / page`;
  if (min) return `From $${min} / page`;
  return `Up to $${max} / page`;
}

/** ?q=, ?style=, ?genre=, ?age= and ?available=now deep links */
function filtersFromUrl(tax: Taxonomy): Filters {
  const pick = (list: string[], v: string | null) => {
    const hit = v ? list.find((x) => x.toLowerCase() === v.toLowerCase()) : undefined;
    return hit ? [hit] : [];
  };
  const available = getQueryParam("available");
  return {
    ...NO_FILTERS,
    styles: pick(tax.styles, getQueryParam("style")),
    genres: pick(tax.genres, getQueryParam("genre")),
    ages: pick(tax.ageGroups, getQueryParam("age")),
    avail: available === "now" ? "now" : available === "30" || available === "60" ? available : "any",
  };
}

/* ---------------- page ---------------- */

export default function IllustratorsPage() {
  usePageTitle("Illustrators");
  const illustrators = useDemo((s) => s.illustrators);
  const taxonomy = useDemo((s) => s.taxonomy);
  const { role, author, isVisitor } = useMe();
  const favs = useFavourites();

  const [q, setQ] = useState(() => getQueryParam("q") ?? "");
  const [f, setF] = useState<Filters>(() => filtersFromUrl(useDemo.getState().taxonomy));
  const [sort, setSort] = useState<Sort>("recommended");
  const [sheet, setSheet] = useState(false);
  const [inviteFor, setInviteFor] = useState<Illustrator | null>(null);

  const live = useMemo(() => illustrators.filter((i) => i.status === "approved"), [illustrators]);
  const pendingCount = useMemo(() => illustrators.filter((i) => i.status === "pending").length, [illustrators]);
  const myGenres = useMemo(() => author?.genres ?? [], [author]);
  const results = useMemo(() => sortList(applyFilters(live, f, q), sort, myGenres), [live, f, q, sort, myGenres]);
  const availCounts = useMemo(() => {
    const base = applyFilters(live, f, q, true);
    return Object.fromEntries(AVAIL_OPTIONS.map((o) => [o.id, base.filter((i) => matchesAvail(i, o.id)).length])) as Record<
      Avail,
      number
    >;
  }, [live, f, q]);

  const active = countActive(f);
  const clearAll = () => {
    setF(NO_FILTERS);
    setQ("");
  };
  const toggleIn = (key: "styles" | "genres" | "ages", v: string) =>
    setF((p) => ({ ...p, [key]: p[key].includes(v) ? p[key].filter((x) => x !== v) : [...p[key], v] }));

  /* removable chips for what's applied */
  const chips: { key: string; label: string; remove: () => void }[] = [
    ...f.styles.map((s) => ({ key: `s-${s}`, label: s, remove: () => toggleIn("styles", s) })),
    ...(f.avail !== "any"
      ? [
          {
            key: "avail",
            label: AVAIL_OPTIONS.find((o) => o.id === f.avail)!.label,
            remove: () => setF((p) => ({ ...p, avail: "any" as Avail })),
          },
        ]
      : []),
    ...(f.min || f.max
      ? [{ key: "price", label: priceLabel(f.min, f.max), remove: () => setF((p) => ({ ...p, min: "", max: "" })) }]
      : []),
    ...f.genres.map((g) => ({ key: `g-${g}`, label: g, remove: () => toggleIn("genres", g) })),
    ...f.ages.map((a) => ({ key: `a-${a}`, label: a, remove: () => toggleIn("ages", a) })),
  ];

  const headerAction =
    role === "author" ? (
      <ButtonLink href="/favourites" variant="secondary">
        <Heart className={cn("size-4 text-rose-500", favs.illustrators.length > 0 && "fill-rose-500")} />
        Saved Illustrators
        {favs.illustrators.length > 0 && (
          <span className="rounded-full bg-canvas px-1.5 text-xs font-bold text-ink-2">{favs.illustrators.length}</span>
        )}
      </ButtonLink>
    ) : role === "illustrator" ? (
      <ButtonLink href="/profile" variant="secondary">
        <UserRoundPen className="size-4" />
        Edit Your Profile
      </ButtonLink>
    ) : role === "admin" ? (
      <ButtonLink href="/admin/moderation" variant="secondary">
        <ShieldCheck className="size-4" />
        Review New Profiles
        {pendingCount > 0 && (
          <span className="rounded-full bg-amber-100 px-1.5 text-xs font-bold text-amber-800">{pendingCount}</span>
        )}
      </ButtonLink>
    ) : isVisitor ? (
      <ButtonLink href="/signup?role=illustrator" variant="secondary">
        Join as an Illustrator
      </ButtonLink>
    ) : null;

  return (
    <div className="page pb-24 pt-page">
      <PageHeader title="Illustrators" subtitle="Find the right artist for your story." actions={headerAction} />

      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)] xl:gap-10">
        {/* Desktop filter sidebar */}
        <aside className="hidden lg:block">
          <Card className="sticky top-24 max-h-[calc(100dvh-7.5rem)] overflow-y-auto overscroll-contain p-card-sm [scrollbar-color:var(--color-line-strong)_transparent] [scrollbar-width:thin]">
            <FilterPanel
              f={f}
              setF={setF}
              taxonomy={taxonomy}
              availCounts={availCounts}
              active={active}
              onClear={() => setF(NO_FILTERS)}
            />
          </Card>
        </aside>

        <section aria-label="Results" className="min-w-0">
          {/* Search + sort */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="relative block min-w-0 flex-1">
              <span className="sr-only">Search illustrators</span>
              <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by name, style or genre"
                enterKeyHint="search"
                className="rounded-full pl-11 pr-11"
              />
              {q && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQ("")}
                  className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-canvas hover:text-ink"
                >
                  <X className="size-4" />
                </button>
              )}
            </label>
            <div className="flex gap-3">
              <Button variant="secondary" className="h-11 shrink-0 lg:hidden" onClick={() => setSheet(true)}>
                <SlidersHorizontal className="size-4" />
                Filters
                {active > 0 && (
                  <span className="flex size-5 items-center justify-center rounded-full bg-brand-600 text-[11px] font-bold text-white">
                    {active}
                  </span>
                )}
              </Button>
              <div className="min-w-0 flex-1 sm:w-[210px] sm:flex-none">
                <Select
                  aria-label="Sort illustrators"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as Sort)}
                  className="rounded-full text-sm font-medium text-ink-2"
                >
                  {SORTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </div>

          {/* Quick style pills (tablet & mobile), like the filter row in the design reference */}
          <div className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 lg:hidden">
            <FilterPill active={f.styles.length === 0} onClick={() => setF((p) => ({ ...p, styles: [] }))}>
              All styles
            </FilterPill>
            {taxonomy.styles.map((s) => (
              <FilterPill key={s} active={f.styles.includes(s)} onClick={() => toggleIn("styles", s)}>
                {s}
              </FilterPill>
            ))}
          </div>

          {/* Count + applied filters */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <p className="mr-1 text-sm text-muted">
              <span className="font-semibold text-ink">{results.length}</span>{" "}
              {results.length === 1 ? "illustrator" : "illustrators"}
              {q.trim() && (
                <>
                  {" "}
                  matching <span className="font-medium text-ink-2">“{q.trim()}”</span>
                </>
              )}
            </p>
            {chips.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={c.remove}
                aria-label={`Remove filter ${c.label}`}
                className="inline-flex h-7 items-center gap-1 rounded-full bg-brand-50 pl-2.5 pr-1.5 text-xs font-semibold text-brand-700 ring-1 ring-inset ring-brand-600/15 transition-colors hover:bg-brand-100"
              >
                {c.label}
                <X className="size-3.5" />
              </button>
            ))}
            {(chips.length > 0 || q.trim()) && (
              <button
                type="button"
                onClick={clearAll}
                className="ml-1 text-xs font-semibold text-muted underline-offset-2 hover:text-ink hover:underline"
              >
                Clear all
              </button>
            )}
          </div>

          {results.length > 0 ? (
            <div className="mt-5 grid gap-6 md:grid-cols-2 xl:grid-cols-3 min-[2100px]:grid-cols-4">
              {results.map((i) => (
                <IllustratorCard
                  key={i.id}
                  illustrator={i}
                  className="animate-fade-up"
                  onInvite={role === "author" && author ? setInviteFor : undefined}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              className="mt-5 py-16"
              icon={<SearchX />}
              title={q.trim() ? `No illustrators match “${q.trim()}”` : "No illustrators match these filters"}
              text="Try removing a filter, widening the price range or searching for a style such as Watercolor."
              action={
                <Button variant="secondary" onClick={clearAll}>
                  Clear All Filters
                </Button>
              }
            />
          )}
        </section>
      </div>

      {/* Mobile & tablet filters */}
      <Modal
        open={sheet}
        onClose={() => setSheet(false)}
        title="Filters"
        footer={
          <div className="flex w-full items-center justify-between gap-3">
            <Button variant="ghost" onClick={() => setF(NO_FILTERS)} disabled={active === 0}>
              Clear All
            </Button>
            <Button onClick={() => setSheet(false)}>
              Show {results.length} {results.length === 1 ? "Illustrator" : "Illustrators"}
            </Button>
          </div>
        }
      >
        <FilterPanel f={f} setF={setF} taxonomy={taxonomy} availCounts={availCounts} active={active} bare />
      </Modal>

      {inviteFor && <InviteModal illustrator={inviteFor} open onClose={() => setInviteFor(null)} />}
    </div>
  );
}

/* ---------------- filter panel (sidebar + mobile modal) ---------------- */

function FilterPanel({
  f,
  setF,
  taxonomy,
  availCounts,
  active,
  onClear,
  bare,
}: {
  f: Filters;
  setF: Dispatch<SetStateAction<Filters>>;
  taxonomy: Taxonomy;
  availCounts: Record<Avail, number>;
  active: number;
  onClear?: () => void;
  /** Inside the modal: no own heading */
  bare?: boolean;
}) {
  const toggleIn = (key: "styles" | "genres" | "ages", v: string) =>
    setF((p) => ({ ...p, [key]: p[key].includes(v) ? p[key].filter((x) => x !== v) : [...p[key], v] }));
  const chip = "h-8 px-3 text-meta";
  const numberInput =
    "h-10 pl-7 pr-2 text-sm [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

  return (
    <div>
      {!bare && (
        <div className="flex items-center justify-between pb-1">
          <h2 className="text-base font-bold text-ink">Filters</h2>
          {active > 0 && onClear && (
            <button type="button" onClick={onClear} className="text-meta font-semibold text-brand-700 hover:underline">
              Clear all
            </button>
          )}
        </div>
      )}

      <FilterSection title="Style" count={f.styles.length} first={bare}>
        <div className="flex flex-wrap gap-2">
          {taxonomy.styles.map((s) => (
            <ChoiceChip key={s} className={chip} selected={f.styles.includes(s)} onClick={() => toggleIn("styles", s)}>
              {s}
            </ChoiceChip>
          ))}
        </div>
      </FilterSection>

      <FilterSection title="Availability" count={f.avail !== "any" ? 1 : 0}>
        <div role="radiogroup" aria-label="Availability" className="-mx-2 space-y-0.5">
          {AVAIL_OPTIONS.map((o) => {
            const on = f.avail === o.id;
            return (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setF((p) => ({ ...p, avail: o.id }))}
                className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm transition-colors hover:bg-canvas"
              >
                <span
                  aria-hidden
                  className={cn(
                    "flex size-[18px] shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                    on ? "border-brand-600" : "border-line-strong"
                  )}
                >
                  {on && <span className="size-2 rounded-full bg-brand-600" />}
                </span>
                <span className={cn("flex-1", on ? "font-semibold text-ink" : "text-ink-2")}>{o.label}</span>
                <span className="text-xs tabular-nums text-faint">{availCounts[o.id]}</span>
              </button>
            );
          })}
        </div>
      </FilterSection>

      <FilterSection title="Price per page" count={f.min || f.max ? 1 : 0}>
        <div className="flex items-center gap-2">
          <label className="relative block flex-1">
            <span className="sr-only">Minimum price per page</span>
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">$</span>
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              placeholder="Min"
              value={f.min}
              onChange={(e) => setF((p) => ({ ...p, min: e.target.value }))}
              className={numberInput}
            />
          </label>
          <span className="text-faint">–</span>
          <label className="relative block flex-1">
            <span className="sr-only">Maximum price per page</span>
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">$</span>
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              placeholder="Max"
              value={f.max}
              onChange={(e) => setF((p) => ({ ...p, max: e.target.value }))}
              className={numberInput}
            />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {PRICE_PRESETS.map((p) => {
            const on = f.min === p.min && f.max === p.max;
            return (
              <ChoiceChip
                key={p.label}
                className={chip}
                selected={on}
                onClick={() => setF((x) => ({ ...x, min: on ? "" : p.min, max: on ? "" : p.max }))}
              >
                {p.label}
              </ChoiceChip>
            );
          })}
        </div>
      </FilterSection>

      <FilterSection title="Genre" count={f.genres.length}>
        <div className="flex flex-wrap gap-2">
          {taxonomy.genres.map((g) => (
            <ChoiceChip key={g} className={chip} selected={f.genres.includes(g)} onClick={() => toggleIn("genres", g)}>
              {g}
            </ChoiceChip>
          ))}
        </div>
      </FilterSection>

      <FilterSection title="Age group" count={f.ages.length}>
        <div className="flex flex-wrap gap-2">
          {taxonomy.ageGroups.map((a) => (
            <ChoiceChip key={a} className={chip} selected={f.ages.includes(a)} onClick={() => toggleIn("ages", a)}>
              {a}
            </ChoiceChip>
          ))}
        </div>
      </FilterSection>
    </div>
  );
}

function FilterSection({
  title,
  count,
  first,
  children,
}: {
  title: string;
  count?: number;
  first?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(true);
  return (
    <div className={cn("py-4", !first && "border-t border-line", first && "pt-1")}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-ink">
          {title}
          {count ? (
            <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand-600 px-1 text-[11px] font-bold text-white">
              {count}
            </span>
          ) : null}
        </span>
        <ChevronDown className={cn("size-4 text-muted transition-transform", open && "rotate-180")} />
      </button>
      {open && <div className="mt-3">{children}</div>}
    </div>
  );
}
