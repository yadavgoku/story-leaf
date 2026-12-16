"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Bell,
  BookOpen,
  FileText,
  Heart,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Palette,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  UserRound,
  UserPlus,
  X,
} from "lucide-react";
import { Avatar } from "@/components/Art";
import { Logo } from "@/components/Logo";
import { ButtonLink, IconButton } from "@/components/ui";
import { ROLE_LABEL } from "@/lib/data";
import { displayName, useDemo, useMe, useMyNotifications, useUnreadMessages } from "@/lib/store";
import type { NotificationType, Role } from "@/lib/types";
import { ago, cn } from "@/lib/utils";

const LINKS: Record<Role, [string, string][]> = {
  visitor: [
    ["Explore", "/"],
    ["Projects", "/projects"],
    ["Illustrators", "/illustrators"],
    ["About", "/#how-it-works"],
  ],
  author: [
    ["Explore", "/"],
    ["Projects", "/projects"],
    ["Illustrators", "/illustrators"],
    ["Dashboard", "/dashboard"],
  ],
  illustrator: [
    ["Explore", "/"],
    ["Projects", "/projects"],
    ["Illustrators", "/illustrators"],
    ["Dashboard", "/dashboard"],
  ],
  admin: [
    ["Explore", "/"],
    ["Projects", "/projects"],
    ["Illustrators", "/illustrators"],
    ["Admin", "/admin"],
  ],
};

const isActive = (path: string, href: string) =>
  href === "/" ? path === "/" : !href.includes("#") && (path === href || path.startsWith(href + "/"));

export const NOTIF_ICON: Record<NotificationType, ReactNode> = {
  application: <FileText className="size-4" />,
  "application-update": <FileText className="size-4" />,
  invitation: <UserPlus className="size-4" />,
  "invitation-update": <UserPlus className="size-4" />,
  message: <MessageCircle className="size-4" />,
  moderation: <ShieldCheck className="size-4" />,
};

/** Closes a popover on outside click / Escape */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && close();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);
  return ref;
}

export function Navbar() {
  const path = usePathname();
  const { role, user, isVisitor } = useMe();
  const [menu, setMenu] = useState<null | "notifications" | "account" | "mobile">(null);
  const [search, setSearch] = useState(false);
  const close = () => setMenu(null);
  useEffect(() => setMenu(null), [path]);

  const links = LINKS[isVisitor ? "visitor" : role];

  return (
    <header className="sticky top-0 z-50 border-b border-honey-200/60 bg-linear-to-r from-honey-200/95 via-honey-50/95 to-white/95 backdrop-blur-md">
      <nav className="page flex h-16 items-center gap-3 md:gap-6">
        <Logo nameClassName="max-[359px]:hidden" />
        <ul className="hidden items-center gap-1 md:flex">
          {links.map(([label, href]) => (
            <li key={href}>
              <Link
                href={href}
                className={cn(
                  "rounded-full px-3 py-2 text-sm transition-colors",
                  isActive(path, href) ? "bg-white/80 font-semibold text-brand-700 shadow-card" : "font-medium text-ink-2 hover:bg-white/50 hover:text-ink"
                )}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <IconButton label="Search" onClick={() => setSearch(true)}>
            <Search className="size-[19px]" />
          </IconButton>

          {isVisitor ? (
            <>
              <ButtonLink href="/signin" variant="secondary" size="sm" className="hidden h-9 px-4 sm:inline-flex">
                Sign In
              </ButtonLink>
              <ButtonLink href="/signup" size="sm" className="h-9 px-4">
                Sign Up
              </ButtonLink>
            </>
          ) : (
            <>
              {role === "author" && (
                <ButtonLink href="/projects/new" size="sm" className="mr-1 hidden h-9 px-4 lg:inline-flex">
                  <Plus className="size-4" /> Post a Project
                </ButtonLink>
              )}
              {role !== "admin" && <MessagesButton />}
              <Notifications open={menu === "notifications"} onToggle={() => setMenu(menu === "notifications" ? null : "notifications")} onClose={close} />
              <AccountMenu open={menu === "account"} onToggle={() => setMenu(menu === "account" ? null : "account")} onClose={close} />
            </>
          )}
          <IconButton
            label={menu === "mobile" ? "Close menu" : "Open menu"}
            className="md:hidden"
            onClick={() => setMenu(menu === "mobile" ? null : "mobile")}
          >
            {menu === "mobile" ? <X className="size-5" /> : <Menu className="size-5" />}
          </IconButton>
        </div>
      </nav>

      {menu === "mobile" && (
        <div className="animate-fade-in border-t border-line bg-white md:hidden">
          <ul className="page flex flex-col py-3">
            {links.map(([label, href]) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={close}
                  className={cn(
                    "block rounded-lg px-3 py-3 text-body",
                    isActive(path, href) ? "bg-brand-50 font-semibold text-brand-700" : "font-medium text-ink-2"
                  )}
                >
                  {label}
                </Link>
              </li>
            ))}
            {isVisitor ? (
              <li className="mt-2 grid grid-cols-2 gap-3 px-1 pb-2">
                <ButtonLink href="/signin" variant="secondary" onClick={close}>
                  Sign In
                </ButtonLink>
                <ButtonLink href="/signup" onClick={close}>
                  Sign Up
                </ButtonLink>
              </li>
            ) : role === "author" ? (
              <li className="mt-2 px-1 pb-2">
                <ButtonLink href="/projects/new" className="w-full" onClick={close}>
                  <Plus className="size-4" /> Post a Project
                </ButtonLink>
              </li>
            ) : null}
          </ul>
        </div>
      )}

      {search && <SearchDialog onClose={() => setSearch(false)} />}
      {user && null}
    </header>
  );
}

function MessagesButton() {
  const unread = useUnreadMessages();
  const router = useRouter();
  return (
    <IconButton label={unread ? `Messages, ${unread} unread` : "Messages"} count={unread} onClick={() => router.push("/messages")}>
      <MessageCircle className="size-[19px]" />
    </IconButton>
  );
}

function Notifications({ open, onToggle, onClose }: { open: boolean; onToggle: () => void; onClose: () => void }) {
  const items = useMyNotifications();
  const markRead = useDemo((s) => s.markNotificationsRead);
  const router = useRouter();
  const unread = items.filter((n) => !n.read).length;
  const ref = useDismiss(open, onClose);
  return (
    <div ref={ref} className="relative">
      <IconButton label={unread ? `Notifications, ${unread} unread` : "Notifications"} count={unread} onClick={onToggle}>
        <Bell className="size-[19px]" />
      </IconButton>
      {open && (
        <div className="fixed inset-x-3 top-[68px] z-50 animate-pop overflow-hidden rounded-2xl border border-line bg-white shadow-pop sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[380px]">
          <div className="flex items-center justify-between px-4 py-3">
            <p className="text-body font-bold text-ink">Notifications</p>
            {unread > 0 && (
              <button type="button" onClick={() => markRead()} className="text-meta font-semibold text-brand-700 hover:underline">
                Mark all as read
              </button>
            )}
          </div>
          <ul className="max-h-[360px] overflow-y-auto border-t border-line">
            {items.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted">You&apos;re all caught up.</li>}
            {items.slice(0, 7).map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => {
                    markRead([n.id]);
                    onClose();
                    router.push(n.href);
                  }}
                  className={cn("flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-canvas", !n.read && "bg-brand-50/40")}
                >
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                    {NOTIF_ICON[n.type]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2">
                      <span className={cn("text-meta leading-snug text-ink", !n.read && "font-semibold")}>{n.title}</span>
                      <span className="shrink-0 text-xs text-faint">{ago(n.at)}</span>
                    </span>
                    <span className="mt-0.5 block truncate text-meta text-muted">{n.body}</span>
                    {n.email === "sent" && (
                      <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-faint">
                        <Mail className="size-3" /> Also sent by email
                      </span>
                    )}
                  </span>
                  {!n.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-brand-500" />}
                </button>
              </li>
            ))}
          </ul>
          <Link
            href="/notifications"
            onClick={onClose}
            className="flex items-center justify-center gap-2 border-t border-line px-4 py-3 text-meta font-semibold text-ink-2 hover:bg-canvas"
          >
            <Settings className="size-4" /> All notifications & email settings
          </Link>
        </div>
      )}
    </div>
  );
}

function AccountMenu({ open, onToggle, onClose }: { open: boolean; onToggle: () => void; onClose: () => void }) {
  const { role, user } = useMe();
  const signOut = useDemo((s) => s.signOut);
  const router = useRouter();
  const ref = useDismiss(open, onClose);
  if (!user) return null;
  const items: [ReactNode, string, string][] =
    role === "admin"
      ? [
          [<LayoutDashboard key="i" className="size-4" />, "Admin overview", "/admin"],
          [<ShieldCheck key="i" className="size-4" />, "Moderation", "/admin/moderation"],
          [<Palette key="i" className="size-4" />, "Styles, genres & ages", "/admin/taxonomy"],
        ]
      : [
          [<LayoutDashboard key="i" className="size-4" />, "Dashboard", "/dashboard"],
          [<UserRound key="i" className="size-4" />, role === "illustrator" ? "Profile & portfolio" : "My profile", "/profile"],
          ...(role === "illustrator"
            ? ([[<BookOpen key="i" className="size-4" />, "View public profile", `/illustrators/${user.id}`]] as [ReactNode, string, string][])
            : []),
          [<Heart key="i" className="size-4" />, "Favourites", "/favourites"],
          [<MessageCircle key="i" className="size-4" />, "Messages", "/messages"],
          [<Settings key="i" className="size-4" />, "Notification settings", "/notifications"],
        ];
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={onToggle}
        aria-label="Account menu"
        aria-expanded={open}
        className="ml-0.5 rounded-full outline-offset-2 transition hover:opacity-90"
      >
        <Avatar spec={user.avatar} name={displayName(user)} size={36} />
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-64 animate-pop overflow-hidden rounded-2xl border border-line bg-white shadow-pop">
          <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
            <Avatar spec={user.avatar} name={displayName(user)} size={40} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{displayName(user)}</p>
              <p className="truncate text-xs text-muted">
                {ROLE_LABEL[role]} · {user.email}
              </p>
            </div>
          </div>
          <ul className="p-1.5">
            {items.map(([icon, label, href]) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onClose}
                  className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink-2 hover:bg-canvas hover:text-ink"
                >
                  <span className="text-muted">{icon}</span>
                  {label}
                </Link>
              </li>
            ))}
            <li className="mt-1 border-t border-line pt-1">
              <button
                type="button"
                onClick={() => {
                  signOut();
                  onClose();
                  router.push("/");
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink-2 hover:bg-canvas hover:text-ink"
              >
                <LogOut className="size-4 text-muted" />
                Sign out
              </button>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const projects = useDemo((s) => s.projects);
  const illustrators = useDemo((s) => s.illustrators);
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  const term = q.trim().toLowerCase();
  const results = useMemo(() => {
    if (!term) return { projects: [], illustrators: [] };
    const has = (...v: string[]) => v.some((x) => x.toLowerCase().includes(term));
    return {
      projects: projects.filter((p) => p.status === "approved" && has(p.title, p.genre, p.style, p.ageGroup)).slice(0, 4),
      illustrators: illustrators
        .filter((i) => i.status === "approved" && has(i.displayName, i.name, ...i.styles, ...i.genres))
        .slice(0, 4),
    };
  }, [term, projects, illustrators]);
  const go = (href: string) => {
    onClose();
    router.push(href);
  };
  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center p-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Search">
      <div className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative w-full max-w-xl animate-pop overflow-hidden rounded-2xl bg-white shadow-pop">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (term) go(`/projects?q=${encodeURIComponent(q.trim())}`);
          }}
          className="flex items-center gap-3 border-b border-line px-4"
        >
          <Search className="size-5 text-muted" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search projects, illustrators, styles…"
            className="h-14 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-faint"
          />
          <kbd className="hidden rounded-md border border-line px-1.5 py-0.5 text-[11px] font-medium text-muted sm:block">Esc</kbd>
        </form>
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {!term && (
            <div className="flex flex-wrap gap-2 p-3">
              {["Watercolor", "Fantasy", "Animals & nature", "Cartoon", "Science & space"].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setQ(s)}
                  className="rounded-full border border-line px-3 py-1.5 text-meta font-medium text-ink-2 hover:border-brand-400 hover:text-brand-700"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
          {term && results.projects.length + results.illustrators.length === 0 && (
            <p className="px-3 py-8 text-center text-sm text-muted">No matches for “{q}”.</p>
          )}
          {results.projects.length > 0 && (
            <div className="mb-1">
              <p className="px-3 pb-1 pt-2 text-xs font-semibold text-muted">Projects</p>
              {results.projects.map((p) => (
                <button key={p.id} type="button" onClick={() => go(`/projects/${p.id}`)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-canvas">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.cover} alt="" className="size-10 rounded-lg object-cover" style={p.coverPosition ? { objectPosition: p.coverPosition } : undefined} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink">{p.title}</span>
                    <span className="block truncate text-xs text-muted">
                      {p.ageGroup} · {p.genre} · {p.style}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
          {results.illustrators.length > 0 && (
            <div>
              <p className="px-3 pb-1 pt-2 text-xs font-semibold text-muted">Illustrators</p>
              {results.illustrators.map((i) => (
                <button key={i.id} type="button" onClick={() => go(`/illustrators/${i.id}`)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-canvas">
                  <Avatar spec={i.avatar} name={i.displayName} size={40} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink">{i.displayName}</span>
                    <span className="block truncate text-xs text-muted">{[...i.styles, ...i.genres].join(" · ")}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
