"use client";

import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import { ArrowRight, CircleCheck, Hourglass, EyeOff, MessageCircle } from "lucide-react";
import { Art, Avatar } from "@/components/Art";
import { ButtonLink, Switch } from "@/components/ui";
import { findUser, prefsOf, unreadIn, useDemo } from "@/lib/store";
import type { EmailPrefs, ModStatus, Thread } from "@/lib/types";
import { ago, cn } from "@/lib/utils";

/* ---------- small helpers ---------- */

export function greeting(d = new Date()) {
  const h = d.getHours();
  if (h >= 5 && h < 12) return "Good morning";
  if (h >= 12 && h < 18) return "Good afternoon";
  return "Good evening";
}

export const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "View all →" style link used in card headers (matches "View Details →" in the reference). */
export function MoreLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "group/more inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-meta font-semibold text-brand-700 hover:text-brand-800",
        className
      )}
    >
      {children}
      <ArrowRight className="size-4 transition-transform group-hover/more:translate-x-0.5" />
    </Link>
  );
}

/** White card with a title row. Lists inside use full-bleed dividers. */
export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className,
  id,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={cn("scroll-mt-24 overflow-hidden rounded-2xl border border-line bg-white shadow-card", className)}
    >
      <div className="flex items-start justify-between gap-4 px-card-sm pb-4 pt-5 sm:px-6">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-ink">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
        </div>
        {action && <div className="pt-1">{action}</div>}
      </div>
      {children}
    </section>
  );
}

/** Compact empty state that sits inside a SectionCard. */
export function CardEmpty({
  icon,
  title,
  text,
  action,
}: {
  icon: ReactNode;
  title: string;
  text?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center border-t border-line px-card py-10 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-brand-50 text-brand-700 [&_svg]:size-5">
        {icon}
      </span>
      <p className="mt-3 text-body font-semibold text-ink">{title}</p>
      {text && <p className="mt-1 max-w-xs text-sm text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Small round artwork used in tile stacks (project covers, avatars). */
export function ArtDot({ src, position, size = 28 }: { src: string; position?: string; size?: number }) {
  return (
    <span className="relative block shrink-0 overflow-hidden rounded-full bg-canvas" style={{ width: size, height: size }}>
      <Art src={src} position={position} />
    </span>
  );
}

/** KPI tile: label, a big number and a short note. The corner shows the people or projects behind
 *  the number (a small artwork stack), or an icon when there are none. */
export function StatTile({
  icon,
  label,
  value,
  note,
  stack,
}: {
  icon: ReactNode;
  label: string;
  value: number | string;
  note?: ReactNode;
  stack?: { key: string; node: ReactNode }[];
}) {
  const shown = stack?.slice(0, 3) ?? [];
  return (
    <div className="rounded-2xl border border-line bg-linear-to-br to-white to-70% p-4 shadow-card odd:from-brand-100/80 even:from-honey-100 sm:p-5">
      <p className="truncate text-meta font-medium text-muted sm:text-sm">{label}</p>
      <div className="mt-2.5 flex h-8 items-center justify-between gap-2">
        <p className="text-stat font-bold leading-none tracking-tight text-ink">{value}</p>
        {shown.length ? (
          <span className="flex shrink-0 -space-x-2">
            {shown.map((x) => (
              <span key={x.key} className="flex rounded-full ring-2 ring-white">
                {x.node}
              </span>
            ))}
          </span>
        ) : (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 [&_svg]:size-4">
            {icon}
          </span>
        )}
      </div>
      {note && <p className="mt-2.5 line-clamp-2 text-meta leading-snug text-muted">{note}</p>}
    </div>
  );
}

/** Welcome banner: greeting and actions on the left, a watercolour fading in from the right
 *  (the same language as the landing hero and the profile cover in the design reference). */
export function DashboardHeader({
  title,
  subtitle,
  actions,
  art,
}: {
  title: ReactNode;
  subtitle: ReactNode;
  actions: ReactNode;
  art: { src: string; position?: string };
}) {
  const fadeLeft = "linear-gradient(90deg, transparent 0%, rgb(0 0 0 / 0.25) 14%, rgb(0 0 0 / 0.8) 32%, #000 48%)";
  const fadeDown = "linear-gradient(180deg, #000 0%, #000 45%, transparent 100%)";
  return (
    <div className="relative overflow-hidden rounded-3xl border border-line bg-white shadow-card">
      {/* mobile: art strip on top, fading into the card */}
      <div
        aria-hidden
        className="relative h-36 md:hidden"
        style={{ maskImage: fadeDown, WebkitMaskImage: fadeDown }}
      >
        <Art src={art.src} position={art.position} eager />
      </div>
      {/* md+: art on the right, fading into the text side */}
      <div
        aria-hidden
        className="absolute inset-y-0 right-0 hidden w-[62%] md:block"
        style={{ maskImage: fadeLeft, WebkitMaskImage: fadeLeft }}
      >
        <Art src={art.src} position={art.position} eager />
      </div>
      <div className="relative px-card-sm pb-6 sm:px-8 md:max-w-[56%] md:py-10 lg:px-10 lg:py-11">
        <h1 className="-mt-4 text-title font-bold leading-tight tracking-tight text-ink md:mt-0">
          {title}
        </h1>
        <p className="mt-2 text-body leading-relaxed text-ink-2">{subtitle}</p>
        <div className="mt-6 flex flex-wrap items-center gap-3">{actions}</div>
      </div>
    </div>
  );
}

/** Friendly banner shown when the signed-in user's own profile isn't live. */
export function ProfileStatusBanner({ status, role }: { status: ModStatus; role: "author" | "illustrator" }) {
  if (status === "approved") return null;
  if (status === "pending")
    return (
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-card-sm py-4 sm:flex-row sm:items-center">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-amber-600 ring-1 ring-amber-200">
          <Hourglass className="size-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-amber-900">Your profile is waiting for approval</p>
          <p className="mt-0.5 text-sm text-amber-800">
            {role === "illustrator"
              ? "An admin checks every new profile before it appears in search. Meanwhile, add your best work so it's ready to go."
              : "An admin checks every new profile. You can already post a project: it goes live once it's approved."}
          </p>
        </div>
        <ButtonLink href="/profile" size="sm" variant="secondary" className="self-start sm:self-auto">
          {role === "illustrator" ? "Finish Profile" : "Edit Profile"}
        </ButtonLink>
      </div>
    );
  return (
    <div className="mt-6 flex items-start gap-3 rounded-2xl border border-line bg-canvas px-card-sm py-4">
      <EyeOff className="mt-0.5 size-5 shrink-0 text-muted" />
      <div>
        <p className="text-sm font-semibold text-ink">
          {status === "hidden" ? "Your profile is hidden for now" : "Your profile was removed"}
        </p>
        <p className="mt-0.5 text-sm text-muted">
          {status === "hidden"
            ? "It doesn't appear in search while an admin checks a few details. We've emailed you about it."
            : "It no longer appears on the platform. We've emailed you with the reason."}
        </p>
      </div>
    </div>
  );
}

/* ---------- Messages card (design reference: "Messages" list) ---------- */

export function MessagesCard({ userId, limit = 3 }: { userId: string; limit?: number }) {
  const threads = useDemo((s) => s.threads);
  const projects = useDemo((s) => s.projects);
  const authors = useDemo((s) => s.authors);
  const illustrators = useDemo((s) => s.illustrators);

  const rows = useMemo(
    () =>
      threads
        .filter((t) => (t.authorId === userId || t.illustratorId === userId) && t.messages.length > 0)
        .map((t) => ({ t, last: t.messages[t.messages.length - 1]!, unread: unreadIn(t, userId) }))
        .sort((a, b) => b.last.at.localeCompare(a.last.at)),
    [threads, userId]
  );
  const unreadTotal = rows.reduce((n, r) => n + r.unread, 0);

  const preview = (t: Thread) => {
    const m = t.messages[t.messages.length - 1]!;
    if (m.system) return m.text;
    const body = m.text || `Sent ${plural(m.images.length, "image")}`;
    if (m.senderId === userId) return `You: ${body}`;
    const who = findUser({ authors, illustrators }, m.senderId);
    return who ? `${firstName(who.name)}: ${body}` : body;
  };

  return (
    <SectionCard
      title="Messages"
      subtitle={unreadTotal ? `${plural(unreadTotal, "unread message")}` : "You're all caught up"}
      action={<MoreLink href="/messages">Open inbox</MoreLink>}
    >
      {rows.length === 0 ? (
        <CardEmpty
          icon={<MessageCircle />}
          title="No conversations yet"
          text="Each project gets its own conversation as soon as someone applies or is invited."
        />
      ) : (
        <ul className="space-y-1 px-2.5 pb-3">
          {rows.slice(0, limit).map(({ t, last, unread }) => {
            const p = projects.find((x) => x.id === t.projectId);
            const other = findUser({ authors, illustrators }, t.authorId === userId ? t.illustratorId : t.authorId);
            return (
              <li key={t.id}>
                <Link
                  href={`/messages?thread=${t.id}`}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-3 transition-colors",
                    unread ? "bg-brand-50/70 hover:bg-brand-50" : "hover:bg-canvas"
                  )}
                >
                  <span className="relative shrink-0">
                    <span className="relative block size-11 overflow-hidden rounded-full bg-canvas">
                      {p && <Art src={p.cover} position={p.coverPosition} />}
                    </span>
                    {other && (
                      <span className="absolute -bottom-1 -right-1 rounded-full ring-2 ring-white">
                        <Avatar
                          spec={other.avatar}
                          name={other.role === "illustrator" ? other.displayName : other.name}
                          size={20}
                        />
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className={cn("truncate text-sm text-ink", unread ? "font-bold" : "font-semibold")}>
                        {p?.title ?? "Project conversation"}
                      </span>
                      <span className="shrink-0 text-xs text-faint">{ago(last.at)}</span>
                    </span>
                    <span className="mt-0.5 flex items-center gap-3">
                      <span className={cn("truncate text-meta", unread ? "text-ink-2" : "text-muted")}>
                        {preview(t)}
                      </span>
                      {unread > 0 && (
                        <span className="ml-auto size-2 shrink-0 rounded-full bg-brand-500" aria-label={`${unread} unread`} />
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}

/* ---------- Email notifications (brief: emails for applications, invitations, messages) ---------- */

type PrefKey = Exclude<keyof EmailPrefs, "frequency">;

const EMAIL_ROWS: Record<"author" | "illustrator", { key: PrefKey; label: string; hint: string }[]> = {
  author: [
    { key: "applications", label: "New applications", hint: "When an illustrator applies" },
    { key: "invitations", label: "Invitation replies", hint: "When an invitation is answered" },
    { key: "messages", label: "Messages", hint: "New messages in your projects" },
  ],
  illustrator: [
    { key: "invitations", label: "Invitations", hint: "When an author invites you" },
    { key: "applications", label: "Application updates", hint: "Shortlisted, accepted or declined" },
    { key: "messages", label: "Messages", hint: "New messages in your projects" },
  ],
};

export function EmailCard({ userId, email, role }: { userId: string; email: string; role: "author" | "illustrator" }) {
  const emailPrefs = useDemo((s) => s.emailPrefs);
  const setEmailPrefs = useDemo((s) => s.setEmailPrefs);
  const pushToast = useDemo((s) => s.pushToast);
  const prefs = useMemo(() => prefsOf({ emailPrefs }, userId), [emailPrefs, userId]);
  const onCount = EMAIL_ROWS[role].filter((r) => prefs[r.key]).length;

  return (
    <SectionCard
      title="Email notifications"
      subtitle={
        onCount === 0 ? (
          "All emails are off"
        ) : (
          <>
            {prefs.frequency === "daily" ? "Daily summary to " : "Sent to "}
            <span className="font-medium text-ink-2">{email}</span>
          </>
        )
      }
      action={<MoreLink href="/notifications">Settings</MoreLink>}
    >
      <ul className="divide-y divide-line border-t border-line">
        {EMAIL_ROWS[role].map((r) => (
          <li key={r.key} className="flex items-center justify-between gap-4 px-card-sm py-3.5 sm:px-6">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">{r.label}</p>
              <p className="mt-0.5 text-meta leading-snug text-muted">{r.hint}</p>
            </div>
            <Switch
              checked={prefs[r.key]}
              label={`Email me about ${r.label.toLowerCase()}`}
              onChange={(v) => {
                setEmailPrefs({ [r.key]: v });
                pushToast({
                  kind: "success",
                  title: v ? `Emails on: ${r.label.toLowerCase()}` : `Emails off: ${r.label.toLowerCase()}`,
                  body: v ? `We'll email ${email}.` : "You'll still see these in your notifications.",
                });
              }}
            />
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}

/** Small "check" row used in checklists. */
export function CheckItem({ done, children, href }: { done: boolean; children: ReactNode; href: string }) {
  if (done)
    return (
      <span className="flex items-center gap-2 text-meta text-ink-2">
        <CircleCheck className="size-4 shrink-0 text-brand-600" />
        {children}
      </span>
    );
  return (
    <Link href={href} className="group flex items-center gap-2 text-meta font-semibold text-brand-700">
      <span className="size-4 shrink-0 rounded-full border-[1.5px] border-dashed border-brand-400" />
      <span className="group-hover:underline">{children}</span>
    </Link>
  );
}
