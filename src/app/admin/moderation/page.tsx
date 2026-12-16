"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { ArrowUpRight, Check, CircleCheck, EyeOff, Inbox, RotateCcw, Trash2 } from "lucide-react";
import { Art } from "@/components/Art";
import { FilterPill } from "@/components/FilterMenu";
import { KIND_LABEL, ModThumb, useModItems, type ModItem, type ModKind } from "@/components/admin/parts";
import { Button, EmptyState, Modal, StatusBadge, Tabs } from "@/components/ui";
import { useDemo } from "@/lib/store";
import type { ModStatus } from "@/lib/types";
import { agoLong, cn, getQueryParam, monthYear, shortDate, usePageTitle } from "@/lib/utils";

type Tab = "projects" | "illustrators" | "authors";
type Filter = ModStatus | "all";

const TABS: Tab[] = ["projects", "illustrators", "authors"];
const KIND: Record<Tab, ModKind> = { projects: "project", illustrators: "illustrator", authors: "author" };
const NOUN: Record<Tab, [string, string]> = {
  projects: ["project", "projects"],
  illustrators: ["illustrator profile", "illustrator profiles"],
  authors: ["author profile", "author profiles"],
};

const FILTERS: { id: Filter; label: string; hint: string }[] = [
  { id: "pending", label: "Pending", hint: "Nobody else can see these until you approve them." },
  { id: "approved", label: "Live", hint: "Visible to everyone on the platform." },
  { id: "hidden", label: "Hidden", hint: "Out of search and listings until you restore them." },
  { id: "removed", label: "Removed", hint: "Taken down. Restore puts them back live." },
  { id: "all", label: "All", hint: "Everything, newest first." },
];

const EMPTY: Record<Filter, (noun: string) => { title: string; text: string }> = {
  pending: (n) => ({ title: "Nothing waiting for review", text: `New ${n} appear here before they go live.` }),
  approved: (n) => ({ title: `No live ${n}`, text: `Approved ${n} show up here.` }),
  hidden: (n) => ({ title: "Nothing hidden", text: `Hidden ${n} stay out of search until you restore them.` }),
  removed: (n) => ({ title: "Nothing removed", text: `Removed ${n} can be restored from here.` }),
  all: (n) => ({ title: `No ${n} yet`, text: "They'll appear here as soon as someone signs up or posts." }),
};

/** Desktop table columns: item · date · status · actions (four sm buttons + view = ~344px) */
const GRID = "lg:grid-cols-[minmax(0,1fr)_124px_352px] xl:grid-cols-[minmax(0,1fr)_128px_132px_352px]";

/** "3 hours ago", "Dec 9", or "Nov 2025" for anything older than this year */
function since(iso: string) {
  const d = new Date(iso);
  if (Date.now() - d.getTime() < 7 * 86_400_000) return agoLong(iso);
  return d.getFullYear() === new Date().getFullYear() ? shortDate(iso) : monthYear(iso);
}

const pick = <T extends string>(value: string | null, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

export default function ModerationPage() {
  usePageTitle("Moderation");
  const items = useModItems();
  const moderate = useDemo((s) => s.moderate);

  const [tab, setTab] = useState<Tab>(() => pick(getQueryParam("tab"), TABS, "projects"));
  const [filter, setFilter] = useState<Filter>(() =>
    pick(getQueryParam("status"), FILTERS.map((f) => f.id), "pending")
  );
  const [confirm, setConfirm] = useState<ModItem | null>(null);
  const closeConfirm = useCallback(() => setConfirm(null), []);

  const matches = useCallback((x: ModItem, f: Filter) => f === "all" || x.status === f, []);
  const rows = useMemo(() => items[KIND[tab]].filter((x) => matches(x, filter)), [items, tab, filter, matches]);
  const filterMeta = FILTERS.find((f) => f.id === filter)!;
  const empty = EMPTY[filter](NOUN[tab][1]);

  const act = (x: ModItem, status: ModStatus) => moderate(x.kind, x.id, status);

  return (
    <div className="page pb-28 pt-page">
      <div className="lg:overflow-hidden lg:rounded-2xl lg:border lg:border-line lg:bg-white lg:shadow-card">
        <div className="lg:px-6 lg:pt-3">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={TABS.map((t) => ({
              id: t,
              label: t === "projects" ? "Projects" : t === "illustrators" ? "Illustrators" : "Authors",
              count: items[KIND[t]].filter((x) => matches(x, filter)).length,
            }))}
          />
        </div>

        <div className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center lg:justify-between lg:px-6">
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:px-0" role="group" aria-label="Status">
            {FILTERS.map((f) => {
              const n = items[KIND[tab]].filter((x) => matches(x, f.id)).length;
              const on = filter === f.id;
              return (
                <FilterPill key={f.id} active={on} onClick={() => setFilter(f.id)}>
                  {f.label}
                  <span
                    className={cn(
                      "min-w-5 rounded-full px-1.5 text-center text-[11px] font-bold",
                      on ? "bg-white/20 text-white" : f.id === "pending" && n > 0 ? "bg-amber-100 text-amber-800" : "bg-sand text-muted"
                    )}
                  >
                    {n}
                  </span>
                </FilterPill>
              );
            })}
          </div>
          <p className="text-meta text-muted">{filterMeta.hint}</p>
        </div>

        {rows.length > 0 && (
          <div className={cn("hidden gap-5 border-y border-line bg-canvas/70 px-card py-2.5 text-xs font-semibold text-muted lg:grid", GRID)}>
            <span>{tab === "projects" ? "Project" : tab === "illustrators" ? "Illustrator" : "Author"}</span>
            <span className="hidden xl:block">{tab === "projects" ? "Submitted" : "Joined"}</span>
            <span>Status</span>
            <span className="text-right">Actions</span>
          </div>
        )}

        {rows.length === 0 ? (
          <div className="lg:border-t lg:border-line lg:p-6">
            <EmptyState
              className="lg:border-0 lg:py-14"
              icon={filter === "pending" ? <CircleCheck /> : <Inbox />}
              title={empty.title}
              text={empty.text}
            />
          </div>
        ) : (
          <ul className="space-y-3 lg:space-y-0 lg:divide-y lg:divide-line">
            {rows.map((x) => (
              <ModRow
                key={x.id}
                item={x}
                onApprove={() => act(x, "approved")}
                onHide={() => act(x, "hidden")}
                onRestore={() => act(x, "approved")}
                onRemove={() => setConfirm(x)}
              />
            ))}
          </ul>
        )}
      </div>

      <Modal
        open={!!confirm}
        onClose={closeConfirm}
        size="sm"
        title={confirm ? `Remove ${confirm.kind === "project" ? `“${confirm.name}”` : confirm.name}?` : ""}
        description="It disappears from the platform and the owner is emailed."
        footer={
          <>
            <Button variant="secondary" onClick={closeConfirm}>
              Cancel
            </Button>
            <Button
              className="bg-red-600 text-white hover:bg-red-700"
              onClick={() => {
                if (confirm) act(confirm, "removed");
                setConfirm(null);
              }}
            >
              <Trash2 className="size-4" /> Remove
            </Button>
          </>
        }
      >
        {confirm && (
          <>
            <div className="flex items-center gap-3 rounded-xl border border-line bg-canvas/60 p-3">
              <ModThumb item={confirm} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{confirm.name}</p>
                <p className="truncate text-xs text-muted">
                  {KIND_LABEL[confirm.kind]} · {confirm.meta.slice(0, 2).join(" · ")}
                </p>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              We&apos;ll email <span className="font-medium text-ink-2">{confirm.owner}</span> to say it was removed. You can
              restore it later from the Removed filter.
            </p>
          </>
        )}
      </Modal>
    </div>
  );
}

/* ---------- one row: a card on small screens, a table row on desktop ---------- */

function ModRow({
  item: x,
  onApprove,
  onHide,
  onRestore,
  onRemove,
}: {
  item: ModItem;
  onApprove: () => void;
  onHide: () => void;
  onRestore: () => void;
  onRemove: () => void;
}) {
  const when = `${x.kind === "project" ? "Submitted" : "Joined"} ${since(x.at)}`;
  const btn = "flex-1 lg:flex-none";
  const actions = (
    <>
      {x.status === "pending" && (
        <Button size="sm" onClick={onApprove} className={btn}>
          <Check className="size-4" strokeWidth={2.5} /> Approve
        </Button>
      )}
      {(x.status === "pending" || x.status === "approved") && (
        <Button size="sm" variant="secondary" onClick={onHide} className={btn}>
          <EyeOff className="size-4" /> Hide
        </Button>
      )}
      {(x.status === "hidden" || x.status === "removed") && (
        <Button size="sm" variant="secondary" onClick={onRestore} className={btn}>
          <RotateCcw className="size-4" /> Restore
        </Button>
      )}
      {x.status !== "removed" && (
        <Button size="sm" variant="danger" onClick={onRemove} className={btn}>
          <Trash2 className="size-4" /> Remove
        </Button>
      )}
    </>
  );
  const view = x.href ? (
    <Link
      href={x.href}
      aria-label={`View ${x.name}`}
      title="View on the site"
      className="hidden size-8 shrink-0 items-center justify-center rounded-full border border-line-strong text-ink-2 transition-colors hover:bg-canvas hover:text-ink lg:ml-1 lg:flex"
    >
      <ArrowUpRight className="size-4" />
    </Link>
  ) : (
    <span className="hidden size-8 shrink-0 lg:ml-1 lg:block" aria-hidden />
  );

  return (
    <li
      className={cn(
        "rounded-2xl border border-line bg-white p-4 shadow-card lg:grid lg:items-center lg:gap-5 lg:rounded-none lg:border-0 lg:px-6 lg:py-4 lg:shadow-none",
        GRID
      )}
    >
      {/* item */}
      <div className="flex min-w-0 gap-3.5">
        <ModThumb item={x} size="lg" />
        <div className="min-w-0 flex-1">
          <StatusBadge status={x.status} className="mb-1.5 lg:hidden" />
          <p className="truncate text-body font-semibold text-ink">
            {x.href ? (
              <Link href={x.href} className="hover:text-brand-700">
                {x.name}
              </Link>
            ) : (
              x.name
            )}
          </p>
          <p className="mt-0.5 truncate text-meta text-muted">{x.meta.join(" · ")}</p>
          {x.shots && x.shots.length > 0 ? (
            <div className="mt-2 flex gap-1.5">
              {x.shots.map((src, k) => (
                <span key={`${src}-${k}`} className="relative block h-9 w-12 overflow-hidden rounded-md bg-canvas ring-1 ring-line">
                  <Art src={src} />
                </span>
              ))}
            </div>
          ) : x.shots ? (
            <p className="mt-1 text-meta italic text-faint">No portfolio images yet</p>
          ) : (
            x.excerpt && <p className="mt-1 line-clamp-1 text-meta text-ink-2">{x.excerpt}</p>
          )}
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-faint xl:hidden">
            {when}
            {x.href && (
              <>
                <span aria-hidden>·</span>
                <Link href={x.href} className="inline-flex items-center gap-0.5 font-semibold text-brand-700 lg:hidden">
                  View <ArrowUpRight className="size-3.5" />
                </Link>
              </>
            )}
          </p>
        </div>
      </div>

      {/* date + status (desktop columns) */}
      <p className="hidden text-meta text-muted xl:block">{since(x.at)}</p>
      <div className="hidden lg:block">
        <StatusBadge status={x.status} />
      </div>

      {/* actions */}
      <div className="mt-4 flex items-center gap-2 border-t border-line pt-3.5 lg:mt-0 lg:justify-end lg:border-0 lg:pt-0">
        {actions}
        {view}
      </div>
    </li>
  );
}
