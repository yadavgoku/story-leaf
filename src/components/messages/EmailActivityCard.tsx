"use client";

import { useMemo, type ReactNode } from "react";
import { FileText, MessageCircle, ShieldCheck, UserPlus } from "lucide-react";
import { Card } from "@/components/ui";
import { useDemo } from "@/lib/store";
import type { NotificationType } from "@/lib/types";
import { cn } from "@/lib/utils";

const GROUPS: { id: string; label: string; types: NotificationType[]; icon: ReactNode; tone: string }[] = [
  { id: "applications", label: "Applications", types: ["application", "application-update"], icon: <FileText />, tone: "bg-violet-50 text-violet-700" },
  { id: "invitations", label: "Invitations", types: ["invitation", "invitation-update"], icon: <UserPlus />, tone: "bg-brand-50 text-brand-700" },
  { id: "messages", label: "Messages", types: ["message"], icon: <MessageCircle />, tone: "bg-sky-50 text-sky-700" },
  { id: "account", label: "Account", types: ["moderation"], icon: <ShieldCheck />, tone: "bg-sand text-ink-2" },
];

const WEEK_MS = 7 * 86_400_000;

/** Admin view: emails sent to members over the last 7 days, counted from the notifications log. */
export function EmailActivityCard() {
  const notifications = useDemo((s) => s.notifications);

  const stats = useMemo(() => {
    const since = Date.now() - WEEK_MS;
    const recent = notifications.filter((n) => n.userId !== "admin" && new Date(n.at).getTime() >= since);
    return {
      groups: GROUPS.map((g) => ({
        ...g,
        count: recent.filter((n) => g.types.includes(n.type) && n.email !== "off").length,
      })),
      sent: recent.filter((n) => n.email === "sent").length,
      digest: recent.filter((n) => n.email === "digest").length,
      off: recent.filter((n) => n.email === "off").length,
    };
  }, [notifications]);

  return (
    <Card className="p-card-sm sm:p-6">
      <h2 className="text-lg font-bold text-ink">Email activity</h2>
      <p className="mt-0.5 text-meta text-muted">Emails to authors and illustrators in the last 7 days</p>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.groups.map((g) => (
          <li key={g.id} className="rounded-xl border border-line p-4">
            <span className={cn("flex size-8 items-center justify-center rounded-full [&_svg]:size-4", g.tone)}>{g.icon}</span>
            <p className="mt-3 text-2xl font-bold tracking-tight text-ink tabular-nums">{g.count}</p>
            <p className="text-meta text-muted">{g.label}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-meta text-muted">
        <span className="font-semibold text-ink-2">{stats.sent}</span> sent instantly ·{" "}
        <span className="font-semibold text-ink-2">{stats.digest}</span> in daily digests ·{" "}
        <span className="font-semibold text-ink-2">{stats.off}</span> skipped because email was off
      </p>
    </Card>
  );
}
