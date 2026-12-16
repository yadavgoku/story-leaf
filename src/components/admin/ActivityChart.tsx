"use client";

import { useState } from "react";
import { ChartColumn, Table2 } from "lucide-react";
import type { ActivityWeek } from "@/lib/types";
import { cn, shortDate } from "@/lib/utils";

type Metric = "signups" | "projects" | "applications";

const METRICS: { id: Metric; label: string; subtitle: string; unit: [string, string] }[] = [
  { id: "signups", label: "Sign-ups", subtitle: "New authors and illustrators each week", unit: ["sign-up", "sign-ups"] },
  { id: "projects", label: "Projects", subtitle: "Book projects posted each week", unit: ["project", "projects"] },
  { id: "applications", label: "Applications", subtitle: "Applications sent to projects each week", unit: ["application", "applications"] },
];

/*
 * Series colours: brand-600 (#976a0b) and brand-400 (#d4a845) from the gold theme, checked with the dataviz
 * palette validator (CVD ΔE 19.8, normal-vision ΔE 19.8). brand-400 sits under 3:1 on white, so the chart
 * ships with a legend, tooltips and a table view.
 */
const ILLUSTRATORS = "bg-brand-600";
const AUTHORS = "bg-brand-400";

/** Clean axis step (1, 2 or 5 × 10ⁿ) for about four gridlines. */
function niceStep(max: number) {
  const raw = Math.max(max, 1) / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const n = raw / pow;
  return Math.max(1, (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow);
}

const total = (w: ActivityWeek, m: Metric) => (m === "signups" ? w.authors + w.illustrators : w[m]);

export function ActivityChart({ weeks }: { weeks: ActivityWeek[] }) {
  const [metric, setMetric] = useState<Metric>("signups");
  const [view, setView] = useState<"chart" | "table">("chart");
  const [active, setActive] = useState<number | null>(null);

  const meta = METRICS.find((m) => m.id === metric)!;
  const values = weeks.map((w) => total(w, metric));
  const step = niceStep(Math.max(...values, 1));
  const top = Math.ceil(Math.max(...values, 1) / step) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, k) => k * step);
  const n = weeks.length;
  const stacked = metric === "signups";
  const unit = (v: number) => (v === 1 ? meta.unit[0] : meta.unit[1]);

  return (
    <section className="rounded-2xl border border-line bg-white p-card-sm shadow-card sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-ink">Weekly activity</h2>
          <p className="mt-0.5 text-sm text-muted">{meta.subtitle}, last 12 weeks</p>
        </div>
        <div className="flex items-center gap-2">
          <div role="radiogroup" aria-label="Show" className="inline-flex rounded-full bg-sand p-1">
            {METRICS.map((m) => (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={metric === m.id}
                onClick={() => {
                  setMetric(m.id);
                  setActive(null);
                }}
                className={cn(
                  "h-8 whitespace-nowrap rounded-full px-3 text-meta font-semibold transition-colors sm:px-3.5",
                  metric === m.id ? "bg-white text-ink shadow-card" : "text-muted hover:text-ink"
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setView(view === "chart" ? "table" : "chart")}
            aria-label={view === "chart" ? "Show as a table" : "Show as a chart"}
            title={view === "chart" ? "Show as a table" : "Show as a chart"}
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line text-ink-2 transition-colors hover:bg-canvas hover:text-ink"
          >
            {view === "chart" ? <Table2 className="size-4" /> : <ChartColumn className="size-4" />}
          </button>
        </div>
      </div>

      {stacked && (
        <div className="mt-4 flex items-center gap-5 text-meta text-ink-2">
          <span className="inline-flex items-center gap-2">
            <span className={cn("size-2.5 rounded-[3px]", AUTHORS)} /> Authors
          </span>
          <span className="inline-flex items-center gap-2">
            <span className={cn("size-2.5 rounded-[3px]", ILLUSTRATORS)} /> Illustrators
          </span>
        </div>
      )}

      {view === "chart" ? (
        <div className={cn("flex", stacked ? "mt-5" : "mt-6")}>
          {/* y axis */}
          <div className="relative mr-2 h-[210px] w-8 shrink-0 sm:h-[230px]" aria-hidden>
            {ticks.map((t) => (
              <span
                key={t}
                className="absolute right-0 text-[11px] leading-[14px] tabular-nums text-faint"
                style={{ bottom: `calc(${(t / top) * 100}% - 7px)` }}
              >
                {t}
              </span>
            ))}
          </div>

          <div className="min-w-0 flex-1">
            <div className="relative h-[210px] sm:h-[230px]">
              {ticks.map((t) => (
                <div
                  key={t}
                  aria-hidden
                  className={cn("absolute inset-x-0 border-t", t === 0 ? "border-line-strong" : "border-line")}
                  style={{ bottom: `${(t / top) * 100}%` }}
                />
              ))}

              <div className="absolute inset-0 flex" role="list" aria-label={`${meta.label} per week`}>
                {weeks.map((w, k) => {
                  const v = values[k]!;
                  const h = (v / top) * 100;
                  const on = active === k;
                  const latest = k === n - 1;
                  const label = `Week of ${shortDate(w.week)}${latest ? " (this week)" : ""}: ${
                    stacked ? `${w.authors} authors and ${w.illustrators} illustrators, ${v} in total` : `${v} ${unit(v)}`
                  }`;
                  return (
                    <div
                      key={w.week}
                      role="listitem"
                      tabIndex={0}
                      aria-label={label}
                      onMouseEnter={() => setActive(k)}
                      onMouseLeave={() => setActive((a) => (a === k ? null : a))}
                      onFocus={() => setActive(k)}
                      onBlur={() => setActive((a) => (a === k ? null : a))}
                      className="relative flex h-full flex-1 cursor-default justify-center outline-none"
                    >
                      {/* hover band: the hit target is the whole column, not just the bar */}
                      <div
                        aria-hidden
                        className={cn(
                          "absolute inset-y-0 inset-x-[2px] rounded-md transition-colors sm:inset-x-1",
                          on && "bg-sand"
                        )}
                      />
                      <div className="relative flex h-full w-full max-w-6 flex-col justify-end px-[3px] sm:px-0">
                        <div className="relative flex flex-col gap-[2px]" style={{ height: `${h}%` }}>
                          {latest && !on && v > 0 && (
                            <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-xs font-semibold tabular-nums text-ink">
                              {v}
                            </span>
                          )}
                          {stacked ? (
                            <>
                              <div
                                className={cn("min-h-0 rounded-t-[4px]", AUTHORS)}
                                style={{ flexGrow: w.authors, flexBasis: 0 }}
                              />
                              <div className={cn("min-h-0", ILLUSTRATORS)} style={{ flexGrow: w.illustrators, flexBasis: 0 }} />
                            </>
                          ) : (
                            <div className={cn("h-full rounded-t-[4px]", ILLUSTRATORS)} />
                          )}
                        </div>
                      </div>

                      {on && (
                        <div
                          role="tooltip"
                          className={cn(
                            "pointer-events-none absolute z-20 w-max min-w-[148px] animate-fade-in rounded-xl border border-line bg-white px-3.5 py-2.5 text-left shadow-pop",
                            k < n / 2 ? "left-full ml-1" : "right-full mr-1"
                          )}
                          style={{ top: `min(${Math.max(0, 100 - h)}%, calc(100% - ${stacked ? 108 : 60}px))` }}
                        >
                          <p className="text-xs font-medium text-muted">
                            Week of {shortDate(w.week)}
                            {latest && " · this week"}
                          </p>
                          {stacked ? (
                            <div className="mt-1.5 space-y-1">
                              <TipRow color={AUTHORS} value={w.authors} label="Authors" />
                              <TipRow color={ILLUSTRATORS} value={w.illustrators} label="Illustrators" />
                              <div className="mt-1.5 flex items-baseline gap-2 border-t border-line pt-1.5">
                                <span className="w-3" />
                                <span className="text-sm font-bold tabular-nums text-ink">{v}</span>
                                <span className="text-xs text-muted">in total</span>
                              </div>
                            </div>
                          ) : (
                            <div className="mt-1.5">
                              <TipRow color={ILLUSTRATORS} value={v} label={unit(v)} />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* x axis */}
            <div className="mt-2 flex h-4" aria-hidden>
              {weeks.map((w, k) => (
                <span key={w.week} className="relative min-w-0 flex-1">
                  <span
                    className={cn(
                      "absolute left-1/2 top-0 -translate-x-1/2 whitespace-nowrap text-[11px] leading-4 tabular-nums text-faint",
                      (n - 1 - k) % 3 !== 0 && "invisible sm:visible",
                      (n - 1 - k) % 2 !== 0 && "sm:invisible lg:visible"
                    )}
                  >
                    {shortDate(w.week)}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">{meta.label} per week, newest first</caption>
            <thead>
              <tr className="border-b border-line text-left">
                <th scope="col" className="py-2 pr-4 text-xs font-semibold text-muted">
                  Week of
                </th>
                {stacked && (
                  <>
                    <th scope="col" className="py-2 pl-4 text-right text-xs font-semibold text-muted">
                      Authors
                    </th>
                    <th scope="col" className="py-2 pl-4 text-right text-xs font-semibold text-muted">
                      Illustrators
                    </th>
                  </>
                )}
                <th scope="col" className="py-2 pl-4 text-right text-xs font-semibold text-muted">
                  {stacked ? "Total" : meta.label}
                </th>
              </tr>
            </thead>
            <tbody>
              {weeks
                .map((w, k) => ({ w, k }))
                .reverse()
                .map(({ w, k }) => (
                  <tr key={w.week} className="border-b border-line last:border-0">
                    <td className="py-2 pr-4 text-ink-2">
                      {shortDate(w.week)}
                      {k === n - 1 && <span className="ml-2 text-xs text-faint">This week</span>}
                    </td>
                    {stacked && (
                      <>
                        <td className="py-2 pl-4 text-right tabular-nums text-ink-2">{w.authors}</td>
                        <td className="py-2 pl-4 text-right tabular-nums text-ink-2">{w.illustrators}</td>
                      </>
                    )}
                    <td className="py-2 pl-4 text-right font-semibold tabular-nums text-ink">{values[k]}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function TipRow({ color, value, label }: { color: string; value: number; label: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className={cn("h-[3px] w-3 shrink-0 -translate-y-[3px] rounded-full", color)} />
      <span className="text-sm font-bold tabular-nums text-ink">{value}</span>
      <span className="text-xs text-muted">{label}</span>
    </div>
  );
}
