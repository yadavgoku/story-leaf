import { ART } from "@/lib/art";
import type { ApplicationStatus, InvitationStatus } from "@/lib/types";
import type { Tone } from "@/lib/utils";

/** Budget choices on the "Post a Book Project" form (whole-book budget, USD). */
export const POST_BUDGETS = [
  { id: "500-1000", label: "$500 – $1k", min: 500, max: 1000 },
  { id: "1000-2000", label: "$1k – $2k", min: 1000, max: 2000 },
  { id: "2000-3000", label: "$2k – $3k", min: 2000, max: 3000 },
  { id: "3000-5000", label: "$3k – $5k", min: 3000, max: 5000 },
  { id: "5000+", label: "$5k+", min: 5000, max: 10000 },
] as const;

/** Focal points that keep the subject in frame when an artwork is cropped to a card cover. */
export const COVER_FOCUS: Record<string, string> = {
  [ART.astronaut.src]: "50% 35%",
  [ART.bookStack.src]: "50% 30%",
  [ART.booksCastle.src]: "78% 50%",
  [ART.panorama.src]: "75% 50%",
  [ART.hero.src]: "70% 50%",
};

/** Default cover when the author doesn't pick one. */
export const DEFAULT_COVER = { src: ART.bookStack.src, position: COVER_FOCUS[ART.bookStack.src] };

const pad = (n: number) => String(n).padStart(2, "0");

/** "YYYY-MM-DD" for a local date `days` from today (for <input type="date">). */
export function localDateInput(days = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Turns "YYYY-MM-DD" into an ISO time at local noon, so the date never shifts across time zones. */
export function dateInputToIso(value: string) {
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return "";
  return new Date(y, m - 1, d, 12, 0, 0, 0).toISOString();
}

/** "Dec 30, 2026" */
export const mediumDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

/** "in 14 days", "tomorrow", "today", "3 days ago" */
export function dueLabel(days: number) {
  if (days > 1) return `in ${days} days`;
  if (days === 1) return "tomorrow";
  if (days === 0) return "today";
  return days === -1 ? "yesterday" : `${-days} days ago`;
}

/** Labels an illustrator sees for their own application. */
export const MY_APPLICATION: Record<ApplicationStatus, { label: string; tone: Tone }> = {
  new: { label: "Awaiting review", tone: "blue" },
  shortlisted: { label: "Shortlisted", tone: "violet" },
  accepted: { label: "Accepted", tone: "green" },
  declined: { label: "Not selected", tone: "gray" },
};

/** Invitation labels ("pending" reads as "Pending review" in STATUS_META, which suits moderation, not invitations). */
export const INVITATION_META: Record<InvitationStatus, { label: string; tone: Tone }> = {
  pending: { label: "Awaiting reply", tone: "amber" },
  accepted: { label: "Accepted", tone: "green" },
  declined: { label: "Declined", tone: "gray" },
};

export const threadHref = (projectId: string, illustratorId: string) =>
  `/messages?thread=t-${projectId}-${illustratorId}`;

export const firstName = (name: string) => name.split(/\s+/)[0] ?? name;
