"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, ChevronDown, CircleCheck, Info, Inbox } from "lucide-react";
import { ActivityChart } from "@/components/admin/ActivityChart";
import {
  DeltaPill,
  EVENT_META,
  EventText,
  KIND_LABEL,
  KpiTile,
  ModThumb,
  Sparkline,
  useModItems,
  type ModItem,
} from "@/components/admin/parts";
import { ArtDot, CardEmpty, MoreLink, plural, SectionCard } from "@/components/dashboard/parts";
import { Avatar } from "@/components/Art";
import { Badge, Button } from "@/components/ui";
import { ADMIN } from "@/lib/data";
import { useDemo } from "@/lib/store";
import type { ActivityWeek, ModStatus } from "@/lib/types";
import { agoLong, cn, usePageTitle } from "@/lib/utils";

/** Seed records have ids like "p3"; anything created while using the demo gets "p-k3j9x2a". */
const createdInDemo = (id: string) => id.includes("-");

const sum = (ws: ActivityWeek[], f: (w: ActivityWeek) => number) => ws.reduce((t, w) => t + f(w), 0);
const change = (now: number, before: number) => (before ? Math.round(((now - before) / before) * 100) : null);
const signups = (w: ActivityWeek) => w.authors + w.illustrators;

export default function AdminOverviewPage() {
  usePageTitle("Admin");
  const activity = useDemo((s) => s.activity);
  const authors = useDemo((s) => s.authors);
  const illustrators = useDemo((s) => s.illustrators);
  const projects = useDemo((s) => s.projects);
  const applications = useDemo((s) => s.applications);
  const events = useDemo((s) => s.events);
  const taxonomy = useDemo((s) => s.taxonomy);
  const moderate = useDemo((s) => s.moderate);
  const items = useModItems();
  const [allEvents, setAllEvents] = useState(false);

  /** The sample weeks, with anything created during this demo counted in the current week. */
  const weeks = useMemo<ActivityWeek[]>(() => {
    const extra = {
      authors: authors.filter((a) => createdInDemo(a.id)).length,
      illustrators: illustrators.filter((i) => createdInDemo(i.id)).length,
      projects: projects.filter((p) => createdInDemo(p.id)).length,
      applications: applications.filter((a) => createdInDemo(a.id)).length,
    };
    return activity.map((w, k) =>
      k === activity.length - 1
        ? {
            ...w,
            authors: w.authors + extra.authors,
            illustrators: w.illustrators + extra.illustrators,
            projects: w.projects + extra.projects,
            applications: w.applications + extra.applications,
          }
        : w
    );
  }, [activity, authors, illustrators, projects, applications]);

  const kpi = useMemo(() => {
    const n = weeks.length;
    const last = weeks.slice(Math.max(0, n - 4));
    const prev = weeks.slice(Math.max(0, n - 8), Math.max(0, n - 4));
    const metric = (f: (w: ActivityWeek) => number) => ({
      value: sum(last, f),
      pct: change(sum(last, f), sum(prev, f)),
      series: weeks.map(f),
      thisWeek: n ? f(weeks[n - 1]!) : 0,
    });
    return {
      signups: { ...metric(signups), authors: sum(last, (w) => w.authors), illustrators: sum(last, (w) => w.illustrators) },
      projects: metric((w) => w.projects),
      applications: metric((w) => w.applications),
    };
  }, [weeks]);

  const queue = useMemo(
    () =>
      [...items.project, ...items.illustrator, ...items.author]
        .filter((x) => x.status === "pending")
        .sort((a, b) => b.at.localeCompare(a.at)),
    [items]
  );
  const pendingProjects = queue.filter((x) => x.kind === "project").length;
  const pendingProfiles = queue.length - pendingProjects;

  const names = useMemo(
    () => [ADMIN.name, ...authors.map((a) => a.name), ...illustrators.flatMap((i) => [i.displayName, i.name])],
    [authors, illustrators]
  );
  const shownEvents = allEvents ? events : events.slice(0, 6);

  return (
    <div className="page pb-28 pt-page">
      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-6">
        <KpiTile
          label="Sign-ups"
          period="Last 4 weeks"
          value={kpi.signups.value}
          visual={<Sparkline values={kpi.signups.series} label="Sign-ups per week, last 12 weeks" />}
          detail={`${kpi.signups.authors} authors · ${kpi.signups.illustrators} illustrators`}
          footer={
            <>
              <DeltaPill pct={kpi.signups.pct} /> vs previous 4 weeks
            </>
          }
        />
        <KpiTile
          label="Projects posted"
          period="Last 4 weeks"
          value={kpi.projects.value}
          visual={<Sparkline values={kpi.projects.series} label="Projects posted per week, last 12 weeks" />}
          detail={`${plural(kpi.projects.thisWeek, "project")} so far this week`}
          footer={
            <>
              <DeltaPill pct={kpi.projects.pct} /> vs previous 4 weeks
            </>
          }
        />
        <KpiTile
          label="Applications"
          period="Last 4 weeks"
          value={kpi.applications.value}
          visual={<Sparkline values={kpi.applications.series} label="Applications per week, last 12 weeks" />}
          detail={`${plural(kpi.applications.thisWeek, "application")} so far this week`}
          footer={
            <>
              <DeltaPill pct={kpi.applications.pct} /> vs previous 4 weeks
            </>
          }
        />
        <KpiTile
          label="Waiting for review"
          period="Right now"
          value={queue.length}
          href="/admin/moderation"
          visual={
            queue.length ? (
              <span className="flex -space-x-2 pb-0.5">
                {queue.slice(0, 4).map((x) => (
                  <span key={`${x.kind}-${x.id}`} className="flex rounded-full ring-2 ring-white">
                    {x.cover ? (
                      <ArtDot src={x.cover.src} position={x.cover.position} size={30} />
                    ) : (
                      <Avatar spec={x.avatar} name={x.name} size={30} />
                    )}
                  </span>
                ))}
              </span>
            ) : undefined
          }
          detail={
            queue.length
              ? `${plural(pendingProjects, "project")} · ${plural(pendingProfiles, "profile")}`
              : "Nothing waiting"
          }
          footer={
            queue.length ? (
              <>
                <Badge tone="amber" dot>
                  Needs review
                </Badge>
                <span className="ml-auto inline-flex items-center gap-1 font-semibold text-brand-700">
                  Review <ArrowRight className="size-4" />
                </span>
              </>
            ) : (
              <Badge tone="green" dot>
                All caught up
              </Badge>
            )
          }
        />
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <ActivityChart weeks={weeks} />

          <SectionCard
            title="Recent activity"
            subtitle="Sign-ups, new projects, applications, invitations and moderation"
          >
            {events.length === 0 ? (
              <CardEmpty icon={<Inbox />} title="No activity yet" text="Sign-ups, projects and applications show up here." />
            ) : (
              <>
                <ul className="divide-y divide-line border-t border-line">
                  {shownEvents.map((e) => {
                    const m = EVENT_META[e.kind];
                    return (
                      <li key={e.id}>
                        <Link
                          href={e.href}
                          className="group flex items-start gap-3.5 px-card-sm py-3.5 transition-colors hover:bg-canvas/70 sm:px-6"
                        >
                          <span
                            className={cn(
                              "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full [&_svg]:size-4",
                              m.tone
                            )}
                            title={m.label}
                          >
                            {m.icon}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm leading-snug text-ink-2">
                              <EventText text={e.text} names={names} />
                            </span>
                            <span className="mt-1 block text-xs text-faint">
                              {m.label} · {agoLong(e.at)}
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                {events.length > 6 && (
                  <button
                    type="button"
                    onClick={() => setAllEvents((v) => !v)}
                    className="flex w-full items-center justify-center gap-1.5 border-t border-line px-card-sm py-3 text-meta font-semibold text-ink-2 transition-colors hover:bg-canvas hover:text-ink"
                  >
                    {allEvents ? "Show less" : `Show all ${events.length}`}
                    <ChevronDown className={cn("size-4 transition-transform", allEvents && "rotate-180")} />
                  </button>
                )}
              </>
            )}
          </SectionCard>
        </div>

        <aside className="flex min-w-0 flex-col gap-6">
          <SectionCard
            title="Needs review"
            subtitle={queue.length ? `${plural(queue.length, "item")} waiting, newest first` : "Nothing waiting"}
            action={<MoreLink href="/admin/moderation">Queue</MoreLink>}
          >
            {queue.length === 0 ? (
              <CardEmpty
                icon={<CircleCheck />}
                title="All caught up"
                text="New projects and profiles appear here before they go live."
              />
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {queue.slice(0, 5).map((x) => (
                  <ReviewRow key={`${x.kind}-${x.id}`} item={x} onApprove={() => moderate(x.kind, x.id, "approved")} />
                ))}
              </ul>
            )}
          </SectionCard>

          <ContentStatus items={items} />

          <SectionCard
            title="Styles, genres & ages"
            subtitle="Power the forms and search filters"
            action={<MoreLink href="/admin/taxonomy">Manage</MoreLink>}
          >
            <ul className="divide-y divide-line border-t border-line">
              {(
                [
                  ["Styles", taxonomy.styles],
                  ["Genres", taxonomy.genres],
                  ["Age groups", taxonomy.ageGroups],
                ] as const
              ).map(([label, list]) => (
                <li key={label} className="px-card-sm py-3 sm:px-6">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-sm font-semibold text-ink">{label}</p>
                    <p className="text-meta tabular-nums text-muted">{list.length}</p>
                  </div>
                  <p className="mt-0.5 truncate text-meta text-muted">{list.join(", ")}</p>
                </li>
              ))}
            </ul>
          </SectionCard>
        </aside>
      </div>

      <p className="mt-10 flex items-start gap-2 text-meta text-muted">
        <Info className="mt-px size-4 shrink-0" />
        Sample data. Sign-ups, projects and applications you create in this demo are added to the current week.
      </p>
    </div>
  );
}

function ReviewRow({ item: x, onApprove }: { item: ModItem; onApprove: () => void }) {
  return (
    <li className="flex items-center gap-3 px-card-sm py-3.5 sm:px-6">
      <ModThumb item={x} size="sm" />
      <div className="min-w-0 flex-1">
        {x.href ? (
          <Link href={x.href} className="line-clamp-2 text-sm font-semibold leading-snug text-ink hover:text-brand-700">
            {x.name}
          </Link>
        ) : (
          <p className="line-clamp-2 text-sm font-semibold leading-snug text-ink">{x.name}</p>
        )}
        <p className="mt-0.5 truncate text-xs text-muted">
          {KIND_LABEL[x.kind]} · {agoLong(x.at).replace(/ minutes? ago$/, " min ago")}
        </p>
      </div>
      <Button size="sm" variant="soft" className="shrink-0" onClick={onApprove} aria-label={`Approve ${x.name}`}>
        Approve
      </Button>
    </li>
  );
}

const STATUS_SEGMENTS: { id: ModStatus; label: string; color: string }[] = [
  { id: "approved", label: "Live", color: "bg-brand-600" },
  { id: "pending", label: "Pending", color: "bg-amber-400" },
  { id: "hidden", label: "Hidden", color: "bg-line-strong" },
  { id: "removed", label: "Removed", color: "bg-red-400" },
];

/** Thin segmented bars: how many projects and profiles are live, pending, hidden or removed. */
function ContentStatus({ items }: { items: Record<"project" | "illustrator" | "author", ModItem[]> }) {
  const rows = (
    [
      ["Projects", items.project],
      ["Illustrators", items.illustrator],
      ["Authors", items.author],
    ] as const
  ).map(([label, list]) => ({
    label,
    total: list.length,
    counts: STATUS_SEGMENTS.map((s) => ({ ...s, n: list.filter((x) => x.status === s.id).length })),
  }));
  return (
    <SectionCard title="Content status" subtitle="Everything on the platform right now">
      <ul className="space-y-4 border-t border-line px-card-sm pb-4 pt-5 sm:px-6">
        {rows.map((r) => (
          <li key={r.label}>
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm font-semibold text-ink">{r.label}</p>
              <p className="truncate text-meta text-muted">
                {r.counts
                  .filter((c) => c.n > 0)
                  .map((c) => `${c.n} ${c.label.toLowerCase()}`)
                  .join(" · ")}
              </p>
            </div>
            <div
              className="mt-2 flex h-2 gap-[2px] overflow-hidden rounded-full bg-sand"
              role="img"
              aria-label={`${r.label}: ${r.counts.map((c) => `${c.n} ${c.label.toLowerCase()}`).join(", ")}`}
            >
              {r.counts
                .filter((c) => c.n > 0)
                .map((c) => (
                  <span key={c.id} className={c.color} style={{ flexGrow: c.n, flexBasis: 0 }} />
                ))}
            </div>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line px-card-sm py-3 text-xs text-muted sm:px-6">
        {STATUS_SEGMENTS.map((s) => (
          <span key={s.id} className="inline-flex items-center gap-1.5">
            <span className={cn("size-2 rounded-full", s.color)} />
            {s.label}
          </span>
        ))}
      </div>
    </SectionCard>
  );
}
