"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  BellRing,
  BookOpen,
  CheckCheck,
  CircleCheck,
  CircleX,
  Heart,
  ImagePlus,
  ListChecks,
  Paperclip,
  UserPlus,
  UserRound,
} from "lucide-react";
import { Art, Avatar } from "@/components/Art";
import { Lightbox } from "@/components/Lightbox";
import { IconButton } from "@/components/ui";
import { ART_BY_SRC } from "@/lib/art";
import { displayName, findUser, useDemo, useFavourites } from "@/lib/store";
import type { AnyUser, Message, Thread } from "@/lib/types";
import { clock, cn, dayLabel, fileToDataUrl, shortDate } from "@/lib/utils";
import { AuthorProfileModal } from "./AuthorProfileModal";
import { Composer } from "./Composer";
import { firstName, otherPartyId } from "./helpers";
import { MenuButton, type MenuItem } from "./MenuButton";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_ATTACHMENTS = 8;
/** Messages from the same person within this window are grouped under one avatar */
const GROUP_MS = 5 * 60_000;

type Row =
  | { kind: "day"; key: string; label: string }
  | { kind: "system"; key: string; m: Message; fresh: boolean }
  | { kind: "msg"; key: string; m: Message; mine: boolean; first: boolean; fresh: boolean };

export function Conversation({
  thread,
  me,
  typing,
  onBack,
  onSent,
  className,
}: {
  thread: Thread;
  me: string;
  typing: boolean;
  onBack: () => void;
  onSent: (threadId: string, withImages: boolean, text: string) => void;
  className?: string;
}) {
  const projects = useDemo((s) => s.projects);
  const authors = useDemo((s) => s.authors);
  const illustrators = useDemo((s) => s.illustrators);
  const sendMessage = useDemo((s) => s.sendMessage);
  const toggleFavourite = useDemo((s) => s.toggleFavourite);
  const pushToast = useDemo((s) => s.pushToast);
  const favs = useFavourites();

  const project = projects.find((p) => p.id === thread.projectId);
  const people = useMemo(() => ({ authors, illustrators }), [authors, illustrators]);
  const author = findUser(people, thread.authorId);
  const illustrator = findUser(people, thread.illustratorId);
  const otherId = otherPartyId(thread, me);
  const other = otherId === thread.authorId ? author : illustrator;
  const iAmAuthor = thread.authorId === me;

  // Authors save the illustrator they're talking to; illustrators save the project.
  const save = iAmAuthor
    ? { kind: "illustrators" as const, id: thread.illustratorId, label: "Save Illustrator" }
    : { kind: "projects" as const, id: thread.projectId, label: "Save Project" };
  const saved = favs[save.kind].includes(save.id);

  const [pending, setPending] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [viewer, setViewer] = useState<{ images: { src: string; title: string }[]; index: number } | null>(null);
  const [authorOpen, setAuthorOpen] = useState(false);
  const dragDepth = useRef(0);

  /* ---------- rows: day separators, system lines, grouped bubbles ---------- */
  // Messages that arrive while the conversation is open animate in; older ones don't.
  const [seenCount] = useState(thread.messages.length);
  const rows = useMemo(() => {
    const out: Row[] = [];
    let day = "";
    let prev: Message | undefined;
    thread.messages.forEach((m, index) => {
      const fresh = index >= seenCount;
      const d = new Date(m.at).toDateString();
      if (d !== day) {
        out.push({ kind: "day", key: `day-${d}`, label: dayLabel(m.at) });
        day = d;
        prev = undefined;
      }
      if (m.system) {
        out.push({ kind: "system", key: m.id, m, fresh });
        prev = undefined;
        return;
      }
      const first =
        !prev || prev.senderId !== m.senderId || new Date(m.at).getTime() - new Date(prev.at).getTime() > GROUP_MS;
      out.push({ kind: "msg", key: m.id, m, mine: m.senderId === me, first, fresh });
      prev = m;
    });
    return out;
  }, [thread.messages, me, seenCount]);

  /* ---------- keep the newest message in view ---------- */
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);
  const count = thread.messages.length;
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [count, typing, pending.length]);

  /* ---------- attachments ---------- */
  const addFiles = useCallback(
    async (list: File[]) => {
      const images = list.filter((f) => f.type.startsWith("image/"));
      if (!images.length) {
        pushToast({ kind: "error", title: "Only images can be attached", body: "Use PNG, JPG or WebP files." });
        return;
      }
      if (images.some((f) => f.size > MAX_BYTES))
        pushToast({ kind: "error", title: "Image too large", body: "Please choose images under 5MB." });
      const ok = images.filter((f) => f.size <= MAX_BYTES).slice(0, Math.max(0, MAX_ATTACHMENTS - pending.length));
      if (!ok.length) return;
      setBusy(true);
      try {
        const urls = await Promise.all(ok.map((f) => fileToDataUrl(f, 1200, 0.82)));
        setPending((p) => [...p, ...urls].slice(0, MAX_ATTACHMENTS));
      } catch {
        pushToast({ kind: "error", title: "Couldn't read that image" });
      } finally {
        setBusy(false);
      }
    },
    [pending.length, pushToast]
  );

  const send = (text: string) => {
    const body = text.trim();
    if (!body && pending.length === 0) return false;
    if (busy) return false;
    const images = pending;
    sendMessage(thread.id, body, images);
    setPending([]);
    onSent(thread.id, images.length > 0, body);
    return true;
  };

  const openImages = (m: Message, index: number) => {
    const who = displayName(findUser(people, m.senderId));
    setViewer({
      images: m.images.map((src) => ({ src, title: `Shared by ${who} · ${shortDate(m.at)}` })),
      index,
    });
  };

  const menu: MenuItem[] = [
    { label: "View project", hint: project?.title, icon: <BookOpen />, href: `/projects/${thread.projectId}` },
    other?.role === "illustrator"
      ? { label: `View ${firstName(other)}'s profile`, hint: other.displayName, icon: <UserRound />, href: `/illustrators/${other.id}` }
      : { label: `View ${firstName(other)}'s profile`, hint: displayName(other), icon: <UserRound />, onSelect: () => setAuthorOpen(true) },
    "divider",
    { label: "Email notification settings", icon: <BellRing />, href: "/notifications" },
  ];

  const seenByOther = thread.lastReadAt[otherId] ?? "";

  return (
    <section
      className={cn("relative min-h-0 flex-col bg-white", className)}
      aria-label={`Conversation about ${project?.title ?? "this project"}`}
      onDragEnter={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        dragDepth.current += 1;
        setDragging(true);
      }}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) e.preventDefault();
      }}
      onDragLeave={() => {
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (dragDepth.current === 0) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        dragDepth.current = 0;
        setDragging(false);
        if (e.dataTransfer.files.length) addFiles(Array.from(e.dataTransfer.files));
      }}
    >
      {/* ---------- header ---------- */}
      <header className="flex h-[76px] shrink-0 items-center gap-2 border-b border-line px-3 sm:gap-3 sm:px-5">
        <IconButton label="Back to conversations" onClick={onBack} className="-ml-1 size-9 md:hidden">
          <ArrowLeft className="size-5" />
        </IconButton>
        <Link
          href={`/projects/${thread.projectId}`}
          className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-canvas sm:size-11"
          aria-label={`Open ${project?.title ?? "project"}`}
        >
          {project && <Art src={project.cover} position={project.coverPosition} eager />}
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            href={`/projects/${thread.projectId}`}
            className="block truncate text-body font-bold leading-snug text-ink hover:text-brand-700"
          >
            {project?.title ?? "Project"}
          </Link>
          <div className="mt-0.5 flex items-center gap-2 text-meta text-muted">
            <span className="hidden shrink-0 -space-x-1 sm:flex" aria-hidden>
              {[author, illustrator].map((u, k) =>
                u ? (
                  <Avatar
                    key={u.id}
                    spec={u.avatar}
                    name={displayName(u)}
                    size={22}
                    className={cn("rounded-full ring-2 ring-white", k === 0 && "z-10")}
                  />
                ) : null
              )}
            </span>
            {typing ? (
              <span className="truncate font-medium text-brand-700">{displayName(other)} is typing…</span>
            ) : (
              <span className="truncate" title={`${displayName(author)} and ${displayName(illustrator)}`}>
                <span className="hidden min-[400px]:inline">Project · </span>2 members
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          aria-pressed={saved}
          aria-label={saved ? "Remove from favourites" : save.label}
          onClick={() => toggleFavourite(save.kind, save.id)}
          className={cn(
            "inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-full border bg-white text-meta font-semibold shadow-[0_1px_2px_rgb(16_24_40/0.05)] transition-colors",
            "w-9 sm:h-10 sm:w-auto sm:px-4",
            "border-line text-ink hover:border-line-strong hover:bg-canvas"
          )}
        >
          <Heart
            className={cn("size-[18px] transition-transform active:scale-90", saved ? "fill-rose-500 text-rose-500" : "text-ink-2")}
          />
          <span className="hidden sm:inline">{saved ? "Saved" : save.label}</span>
        </button>
        <MenuButton items={menu} label="Conversation options" buttonClassName="size-9 sm:size-10" />
      </header>

      {/* ---------- messages ---------- */}
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-card-sm sm:px-6">
        <div className="flex min-h-full flex-col justify-end">
          <Intro
            cover={project?.cover}
            position={project?.coverPosition}
            title={project?.title ?? "Project"}
            other={other}
            iAmAuthor={iAmAuthor}
          />

          {rows.map((r) => {
            if (r.kind === "day") return <DaySeparator key={r.key} label={r.label} />;
            if (r.kind === "system") return <SystemLine key={r.key} m={r.m} fresh={r.fresh} />;
            const sender = r.mine ? undefined : findUser(people, r.m.senderId);
            return (
              <Bubble
                key={r.key}
                m={r.m}
                mine={r.mine}
                first={r.first}
                sender={sender}
                seen={seenByOther >= r.m.at}
                fresh={r.fresh}
                onOpenImage={(i) => openImages(r.m, i)}
              />
            );
          })}

          {typing && other && <Typing other={other} />}
        </div>
      </div>

      <Composer
        pending={pending}
        busy={busy}
        onRemove={(i) => setPending((p) => p.filter((_, k) => k !== i))}
        onFiles={addFiles}
        onSend={send}
      />

      {dragging && (
        <div className="pointer-events-none absolute inset-2 z-20 flex animate-fade-in flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-brand-400 bg-brand-50/90 text-brand-800">
          <span className="flex size-12 items-center justify-center rounded-full bg-white text-brand-700 shadow-card">
            <ImagePlus className="size-6" />
          </span>
          <p className="text-body font-semibold">Drop images to attach them</p>
          <p className="text-meta text-brand-700/80">PNG, JPG or WebP up to 5MB</p>
        </div>
      )}

      <Lightbox
        images={viewer?.images ?? []}
        index={viewer?.index ?? null}
        onIndex={(i) => setViewer((v) => (i === null || !v ? null : { ...v, index: i }))}
      />
      {other?.role === "author" && (
        <AuthorProfileModal author={other} open={authorOpen} onClose={() => setAuthorOpen(false)} />
      )}
    </section>
  );
}

/* ================= pieces ================= */

function Intro({
  cover,
  position,
  title,
  other,
  iAmAuthor,
}: {
  cover?: string;
  position?: string;
  title: string;
  other?: AnyUser;
  iAmAuthor: boolean;
}) {
  return (
    <div className="flex flex-col items-center px-4 pb-4 pt-2 text-center">
      {cover && (
        <div className="relative h-24 w-40 overflow-hidden rounded-2xl bg-canvas shadow-card">
          <Art src={cover} position={position} />
        </div>
      )}
      <p className="mt-3 text-body font-bold text-ink">{title}</p>
      <p className="mt-1 max-w-sm text-meta leading-relaxed text-muted">
        Your conversation with {displayName(other)}
        {iAmAuthor ? " about your project" : " about this project"}. Share ideas, sketches and reference images here.
      </p>
    </div>
  );
}

function DaySeparator({ label }: { label: string }) {
  return (
    <div className="mb-1 mt-6 flex items-center gap-3" role="separator" aria-label={label}>
      <span className="h-px flex-1 bg-line" />
      <span className="text-xs font-semibold text-faint">{label}</span>
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

function systemIcon(text: string): ReactNode {
  const t = text.toLowerCase();
  if (t.includes("invited")) return <UserPlus className="size-3.5" />;
  if (t.includes("declined")) return <CircleX className="size-3.5" />;
  if (t.includes("shortlisted")) return <ListChecks className="size-3.5" />;
  return <CircleCheck className="size-3.5" />;
}

function SystemLine({ m, fresh }: { m: Message; fresh: boolean }) {
  return (
    <div className={cn("mt-4 flex justify-center px-2", fresh && "animate-fade-up")}>
      <span className="inline-flex max-w-full items-start gap-1.5 rounded-2xl bg-sand px-3 py-1.5 text-xs font-medium leading-snug text-muted">
        <span className="mt-px shrink-0 text-faint">{systemIcon(m.text)}</span>
        <span>
          {m.text}
          <span className="whitespace-nowrap text-faint"> · {clock(m.at)}</span>
        </span>
      </span>
    </div>
  );
}

function Meta({ at, mine, seen }: { at: string; mine: boolean; seen: boolean }) {
  return (
    <span
      className={cn(
        "mt-1 flex items-center justify-end gap-1 text-[11px] tabular-nums",
        mine ? "text-brand-900/45" : "text-faint"
      )}
    >
      {clock(at)}
      {mine && (
        <CheckCheck
          className={cn("size-3.5", seen ? "text-brand-600" : "text-brand-900/35")}
          aria-label={seen ? "Seen" : "Delivered"}
        />
      )}
    </span>
  );
}

function Bubble({
  m,
  mine,
  first,
  sender,
  seen,
  fresh,
  onOpenImage,
}: {
  m: Message;
  mine: boolean;
  first: boolean;
  sender?: AnyUser;
  seen: boolean;
  fresh: boolean;
  onOpenImage: (index: number) => void;
}) {
  const hasText = m.text.trim().length > 0;
  const shown = m.images.slice(0, 4);
  const extra = m.images.length - shown.length;
  return (
    <div
      className={cn(
        "flex gap-2.5",
        mine ? "justify-end" : "justify-start",
        first ? "mt-5" : "mt-1.5",
        fresh && "animate-fade-up"
      )}
    >
      {!mine &&
        (first ? (
          <Avatar spec={sender?.avatar} name={displayName(sender)} size={36} className="mt-0.5" />
        ) : (
          <span className="w-9 shrink-0" aria-hidden />
        ))}
      <div className={cn("flex min-w-0 max-w-[85%] flex-col gap-1.5 sm:max-w-[72%] xl:max-w-[62%]", mine ? "items-end" : "items-start")}>
        {hasText && (
          <div
            className={cn(
              "max-w-full rounded-2xl px-4 pb-2 pt-2.5 text-sm leading-relaxed text-ink",
              mine ? "rounded-tr-md bg-brand-100" : "rounded-tl-md bg-sand"
            )}
          >
            <p className="whitespace-pre-wrap break-words">{m.text}</p>
            <Meta at={m.at} mine={mine} seen={seen} />
          </div>
        )}
        {shown.length > 0 && (
          <div className="max-w-full rounded-2xl border border-line bg-white p-2 shadow-card">
            <div className="flex items-center gap-2">
              {/* One row that shrinks to fit (never wraps), like the sketch strip in the design reference */}
              <div
                className="grid min-w-0 flex-1 gap-2"
                style={{ gridTemplateColumns: `repeat(${shown.length}, minmax(0, 112px))` }}
              >
                {shown.map((src, i) => (
                  <button
                    key={`${m.id}-${i}`}
                    type="button"
                    onClick={() => onOpenImage(i)}
                    aria-label={`Open image ${i + 1} of ${m.images.length}`}
                    className="group relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-canvas"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={ART_BY_SRC[src]?.alt ?? "Shared image"}
                      draggable={false}
                      className="absolute inset-0 size-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    {i === shown.length - 1 && extra > 0 && (
                      <span className="absolute inset-0 flex items-center justify-center bg-ink/55 text-lg font-semibold text-white">
                        +{extra}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              <Paperclip className="mx-1.5 hidden size-4 shrink-0 text-faint sm:block" aria-hidden />
            </div>
            {!hasText && (
              <div className="px-1">
                <Meta at={m.at} mine={mine} seen={seen} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Animated dots; the header already says "<name> is typing…". */
function Typing({ other }: { other: AnyUser }) {
  return (
    <div className="mt-5 flex animate-fade-in items-start gap-2.5" role="status" aria-label={`${displayName(other)} is typing`}>
      <Avatar spec={other.avatar} name={displayName(other)} size={36} className="mt-0.5" />
      <div className="inline-flex h-11 items-center gap-1 rounded-2xl rounded-tl-md bg-sand px-4">
        <span className="size-1.5 animate-bounce rounded-full bg-muted/70 [animation-delay:-0.3s]" />
        <span className="size-1.5 animate-bounce rounded-full bg-muted/70 [animation-delay:-0.15s]" />
        <span className="size-1.5 animate-bounce rounded-full bg-muted/70" />
      </div>
    </div>
  );
}
