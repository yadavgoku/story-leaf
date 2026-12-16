"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { Bell, CheckCheck, FileCheck2, FileText, Mail, MessageCircle, Newspaper, ShieldCheck, UserCheck, UserPlus } from "lucide-react";
import { Art, Avatar } from "@/components/Art";
import { Card, EmptyState, Tabs } from "@/components/ui";
import { displayName, useDemo, useMyNotifications } from "@/lib/store";
import type { Notification, NotificationType } from "@/lib/types";
import { agoLong, cn } from "@/lib/utils";
import { personOfNotification, projectOfNotification } from "./helpers";

export const NOTIFICATION_META: Record<NotificationType, { icon: ReactNode; tone: string; label: string }> = {
  application: { icon: <FileText />, tone: "bg-violet-50 text-violet-700", label: "Application" },
  "application-update": { icon: <FileCheck2 />, tone: "bg-violet-50 text-violet-700", label: "Application update" },
  invitation: { icon: <UserPlus />, tone: "bg-brand-50 text-brand-700", label: "Invitation" },
  "invitation-update": { icon: <UserCheck />, tone: "bg-brand-50 text-brand-700", label: "Invitation update" },
  message: { icon: <MessageCircle />, tone: "bg-sky-50 text-sky-700", label: "Message" },
  moderation: { icon: <ShieldCheck />, tone: "bg-sand text-ink-2", label: "Account" },
};

function groupLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return "Earlier";
}

export function EmailChip({ email }: { email: Notification["email"] }) {
  if (email === "off") return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
        email === "sent" ? "bg-sky-50 text-sky-700" : "bg-sand text-ink-2"
      )}
    >
      {email === "sent" ? <Mail className="size-3" /> : <Newspaper className="size-3" />}
      {email === "sent" ? "Emailed" : "In daily digest"}
    </span>
  );
}

export function NotificationFeed() {
  const items = useMyNotifications();
  const projects = useDemo((s) => s.projects);
  const threads = useDemo((s) => s.threads);
  const authors = useDemo((s) => s.authors);
  const illustrators = useDemo((s) => s.illustrators);
  const people = useMemo(() => [...illustrators, ...authors], [illustrators, authors]);
  const markRead = useDemo((s) => s.markNotificationsRead);
  // Admin alerts stay in the app (the store never emails admins), so no email chips for them.
  const isAdmin = useDemo((s) => s.role === "admin");
  const [tab, setTab] = useState<"all" | "unread">("all");

  const sorted = useMemo(() => [...items].sort((a, b) => b.at.localeCompare(a.at)), [items]);
  const unreadCount = sorted.filter((n) => !n.read).length;
  const list = tab === "all" ? sorted : sorted.filter((n) => !n.read);

  const groups = useMemo(() => {
    const out: { label: string; items: Notification[] }[] = [];
    for (const n of list) {
      const label = groupLabel(n.at);
      const g = out[out.length - 1];
      if (g && g.label === label) g.items.push(n);
      else out.push({ label, items: [n] });
    }
    return out;
  }, [list]);

  return (
    <Card className="min-w-0 overflow-hidden">
      <section aria-label="Notifications">
        <div className="relative pt-3">
          <Tabs
            tabs={[
              { id: "all", label: "All", count: sorted.length },
              { id: "unread", label: "Unread", count: unreadCount },
            ]}
            value={tab}
            onChange={setTab}
            className="px-card-sm pr-44 sm:px-6"
          />
          <button
            type="button"
            onClick={() => markRead()}
            disabled={unreadCount === 0}
            className="absolute right-4 top-3 inline-flex items-center gap-1.5 rounded-full px-1.5 pt-1 text-meta font-semibold text-brand-700 transition-colors hover:text-brand-800 disabled:text-faint sm:right-5"
          >
            <CheckCheck className="size-4" />
            Mark all as read
          </button>
        </div>

        {list.length === 0 ? (
          <EmptyState
            className="rounded-none border-0 py-14 lg:min-h-[420px] lg:justify-center"
            icon={<Bell />}
            title={tab === "unread" ? "You're all caught up" : "No notifications yet"}
            text={
              tab === "unread"
                ? "New applications, invitations and messages will show up here, and in your inbox if email is on."
                : "When something happens on your projects, you'll see it here."
            }
            action={
              tab === "unread" && sorted.length > 0 ? (
                <button type="button" onClick={() => setTab("all")} className="text-sm font-semibold text-brand-700 hover:underline">
                  See all notifications
                </button>
              ) : undefined
            }
          />
        ) : (
          groups.map((g, gi) => (
            <div key={g.label}>
              <p className={cn("bg-canvas/70 px-card-sm py-2 text-xs font-semibold text-muted sm:px-6", gi > 0 && "border-t border-line")}>
                {g.label}
              </p>
              <ul className="divide-y divide-line border-t border-line">
                {g.items.map((n) => {
                  const meta = NOTIFICATION_META[n.type];
                  const project = projectOfNotification(n, projects, threads);
                  const person = project ? undefined : personOfNotification(n, people);
                  const shot = person?.role === "illustrator" ? person.portfolio[0]?.src : undefined;
                  return (
                    <li key={n.id}>
                      <Link
                        href={n.href}
                        onClick={() => !n.read && markRead([n.id])}
                        className={cn(
                          "group relative flex items-start gap-4 px-card-sm py-4 transition-colors sm:px-6",
                          n.read ? "hover:bg-canvas/70" : "bg-brand-50/45 hover:bg-brand-50/80"
                        )}
                      >
                        {!n.read && (
                          <span className="absolute left-2 top-[34px] size-2 rounded-full bg-brand-500 sm:left-2.5" aria-label="Unread" />
                        )}
                        <span
                          className={cn("flex size-10 shrink-0 items-center justify-center rounded-full [&_svg]:size-[18px]", meta.tone)}
                          title={meta.label}
                        >
                          {meta.icon}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={cn("block text-body leading-snug text-ink", n.read ? "font-medium" : "font-semibold")}>
                            {n.title}
                          </span>
                          <span className="mt-0.5 line-clamp-2 block text-sm leading-relaxed text-muted">{n.body}</span>
                          <span className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                            <span className="text-xs text-faint">{agoLong(n.at)}</span>
                            {!isAdmin && <EmailChip email={n.email} />}
                          </span>
                        </span>
                        {project || shot ? (
                          <span className="relative hidden size-14 shrink-0 overflow-hidden rounded-xl bg-canvas ring-1 ring-ink/5 sm:block">
                            <Art src={project?.cover ?? shot!} position={project?.coverPosition} alt="" />
                          </span>
                        ) : person ? (
                          <Avatar spec={person.avatar} name={displayName(person)} size={56} className="hidden sm:inline-flex" />
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </section>
    </Card>
  );
}
