import { clsx, type ClassValue } from "clsx";
import { useEffect } from "react";
import { APP_NAME, APP_TAGLINE } from "@/lib/brand";
import { extendTailwindMerge } from "tailwind-merge";
import type { Illustrator } from "./types";

/** tailwind-merge must know the custom size tokens from globals.css, or it mistakes text-title for a colour. */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["meta", "body", "lead", "section", "title", "title-lg", "title-xl", "display", "stat"],
      spacing: ["card", "card-sm", "grid", "page", "section"],
    },
  },
});
export const cn = (...v: ClassValue[]) => twMerge(clsx(v));

/* ---------- time ---------- */

export const nowIso = () => new Date().toISOString();

/** ISO time `days` from today (negative = past) at a given local hour. */
export function at(days: number, hour = 10, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export const minsAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
export const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
export const monthYear = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric" });
export const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

/** Compact relative time: now, 5m, 3h, 2d, Dec 3 */
export function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 604800) return `${Math.floor(s / 86400)}d`;
  return shortDate(iso);
}

/** Readable relative time: just now, 5 minutes ago, yesterday, Dec 3 */
export function agoLong(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) {
    const m = Math.floor(s / 60);
    return `${m} minute${m === 1 ? "" : "s"} ago`;
  }
  if (s < 86400) {
    const h = Math.floor(s / 3600);
    return `${h} hour${h === 1 ? "" : "s"} ago`;
  }
  if (s < 172800) return "yesterday";
  if (s < 604800) return `${Math.floor(s / 86400)} days ago`;
  return shortDate(iso);
}

/** Label for a day separator in a chat: Today, Yesterday, Mon, Dec 14 */
export function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const y = new Date();
  y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === y.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

export const daysUntil = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);

/* ---------- money ---------- */

/** $800, $1k, $1.5k */
export function money(n: number) {
  if (n >= 1000) {
    const k = n / 1000;
    return `$${Number.isInteger(k) ? k : k.toFixed(1).replace(/\.0$/, "")}k`;
  }
  return `$${n}`;
}
export const fullMoney = (n: number) => `$${n.toLocaleString("en-US")}`;
/** "$1k – $2k" */
export const budgetLabel = (min: number, max: number) => `${money(min)} – ${money(max)}`;
/** "$35 – $60 / page" */
export const rateLabel = (min: number, max: number) => `$${min} – $${max} / page`;

/* ---------- people ---------- */

export const uid = (prefix = "id") => `${prefix}-${Math.random().toString(36).slice(2, 9)}`;

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

const SWATCHES = ["#fde3d0", "#dde6fb", "#d6f0df", "#fbdfe9", "#ebe1fa", "#fbefc6"];
export const swatch = (seed: string) =>
  SWATCHES[[...seed].reduce((a, c) => a + c.charCodeAt(0), 0) % SWATCHES.length]!;

export type Tone = "green" | "amber" | "gray" | "red" | "blue" | "violet";

export function availabilityOf(i: Pick<Illustrator, "availability" | "availableFrom">): {
  label: string;
  short: string;
  tone: Tone;
} {
  if (i.availability === "available") return { label: "Available now", short: "Available", tone: "green" };
  if (i.availability === "from")
    return {
      label: `Available from ${shortDate(i.availableFrom!)}`,
      short: `From ${shortDate(i.availableFrom!)}`,
      tone: "amber",
    };
  return { label: `Booked until ${monthYear(i.availableFrom!)}`, short: "Booked", tone: "gray" };
}

/* ---------- files ---------- */

/** Reads an image file, scales it down to `max` px on its long side, returns a JPEG data URL. */
export async function fileToDataUrl(file: File, max = 1400, quality = 0.85): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* ---------- hooks ---------- */

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : `${APP_NAME} · ${APP_TAGLINE}`;
  }, [title]);
}

/** Reads ?name= from the URL once on mount (avoids useSearchParams + Suspense). */
export function getQueryParam(name: string): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get(name);
}
