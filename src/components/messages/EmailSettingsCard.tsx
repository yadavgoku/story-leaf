"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check, FileText, Mail, MessageCircle, ShieldCheck, UserPlus } from "lucide-react";
import { Card, Switch } from "@/components/ui";
import { prefsOf, useDemo, useMe } from "@/lib/store";
import type { EmailPrefs } from "@/lib/types";
import { cn } from "@/lib/utils";

type Kind = "applications" | "invitations" | "messages";

const COPY: Record<"author" | "illustrator", Record<Kind, { title: string; text: string; icon: ReactNode }>> = {
  author: {
    applications: { title: "New applications", text: "When an illustrator applies to your project", icon: <FileText /> },
    invitations: { title: "Invitations", text: "When an illustrator accepts or declines your invitation", icon: <UserPlus /> },
    messages: { title: "Messages", text: "When an illustrator sends you a message", icon: <MessageCircle /> },
  },
  illustrator: {
    applications: { title: "New applications", text: "When an author updates your application", icon: <FileText /> },
    invitations: { title: "Invitations", text: "When an author invites you to a project", icon: <UserPlus /> },
    messages: { title: "Messages", text: "When an author sends you a message", icon: <MessageCircle /> },
  },
};

const KINDS: Kind[] = ["applications", "invitations", "messages"];

/**
 * Email preferences. Rows with switches on small screens; a row of tiles on desktop,
 * where the card spans the full page width.
 */
export function EmailSettingsCard({ id, highlight }: { id?: string; highlight?: boolean }) {
  const { role, user } = useMe();
  const userId = useDemo((s) => s.userId);
  const allPrefs = useDemo((s) => s.emailPrefs);
  const setEmailPrefs = useDemo((s) => s.setEmailPrefs);
  const prefs = prefsOf({ emailPrefs: allPrefs }, userId ?? "");
  const [savedAt, setSavedAt] = useState(0);

  useEffect(() => {
    if (!savedAt) return;
    const t = setTimeout(() => setSavedAt(0), 2200);
    return () => clearTimeout(t);
  }, [savedAt]);

  const update = (patch: Partial<EmailPrefs>) => {
    setEmailPrefs(patch);
    setSavedAt(Date.now());
  };

  const member = role === "author" || role === "illustrator";
  const anyOn = prefs.applications || prefs.invitations || prefs.messages;

  return (
    <Card
      id={id}
      className={cn("scroll-mt-24 p-card-sm transition-shadow duration-500 sm:p-6", highlight && "ring-4 ring-brand-100")}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <Mail className="size-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold leading-tight text-ink">Email notifications</h2>
            <p className="mt-0.5 truncate text-meta text-muted">
              {member && user ? (
                <>
                  Sent to <span className="font-medium text-ink-2">{user.email}</span>
                  <span className="hidden sm:inline"> · changes save automatically</span>
                </>
              ) : (
                "Chosen by each author and illustrator"
              )}
            </p>
          </div>
        </div>
        {savedAt > 0 && (
          <span
            className="mt-1 inline-flex shrink-0 animate-fade-in items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700"
            role="status"
          >
            <Check className="size-3.5" strokeWidth={3} /> Saved
          </span>
        )}
      </div>

      {!member ? (
        <div className="mt-5 flex gap-3 rounded-xl bg-canvas p-4">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-ink-2" />
          <p className="text-sm leading-relaxed text-ink-2">
            Admins get moderation alerts here in the app. Authors and illustrators choose which emails they get (new
            applications, invitations and messages) and whether they arrive instantly or as a daily digest.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid gap-x-4 lg:grid-cols-4">
          <ul className="divide-y divide-line border-y border-line lg:col-span-3 lg:grid lg:grid-cols-3 lg:gap-4 lg:divide-y-0 lg:border-0">
            {KINDS.map((k) => {
              const c = COPY[role][k];
              const sw = <Switch checked={prefs[k]} onChange={(v) => update({ [k]: v })} label={`${c.title} emails`} />;
              return (
                <li
                  key={k}
                  className={cn(
                    "flex items-center gap-3 py-3.5 transition-colors lg:flex-col lg:items-stretch lg:gap-0 lg:rounded-xl lg:border lg:p-4",
                    prefs[k] ? "lg:border-brand-200 lg:bg-brand-50/40" : "lg:border-line"
                  )}
                >
                  <div className="flex shrink-0 items-center justify-between lg:mb-3">
                    <span
                      className={cn(
                        "flex size-8 items-center justify-center rounded-full transition-colors [&_svg]:size-4",
                        prefs[k] ? "bg-brand-100/70 text-brand-700" : "bg-sand text-muted"
                      )}
                    >
                      {c.icon}
                    </span>
                    <span className="hidden lg:inline-flex">{sw}</span>
                  </div>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">{c.title}</span>
                    <span className="block text-meta leading-snug text-muted">{c.text}</span>
                  </span>
                  <span className="inline-flex lg:hidden">{sw}</span>
                </li>
              );
            })}
          </ul>

          <div className={cn("pt-5 transition-opacity lg:rounded-xl lg:bg-canvas lg:p-4", !anyOn && "opacity-60")}>
            <p className="text-sm font-semibold text-ink">How often</p>
            <div role="radiogroup" aria-label="Email frequency" className="mt-2 grid grid-cols-2 gap-1 rounded-full bg-line p-1">
              {(
                [
                  ["instant", "Instant"],
                  ["daily", "Daily digest"],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={prefs.frequency === v}
                  disabled={!anyOn}
                  onClick={() => update({ frequency: v })}
                  className={cn(
                    "h-8 whitespace-nowrap rounded-full px-2 text-meta font-semibold transition-colors",
                    prefs.frequency === v ? "bg-white text-ink shadow-card" : "text-muted hover:text-ink"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-meta leading-snug text-muted">
              {!anyOn
                ? "All emails are off. Everything still shows up here."
                : prefs.frequency === "instant"
                  ? "We email you as soon as something happens."
                  : "One summary email each morning instead."}
            </p>
          </div>
        </div>
      )}
    </Card>
  );
}
