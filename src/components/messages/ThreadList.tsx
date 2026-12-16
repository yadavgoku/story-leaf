"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Search, SquarePen, X } from "lucide-react";
import { Art, Avatar } from "@/components/Art";
import { IconButton } from "@/components/ui";
import { displayName, findUser, unreadIn, useDemo } from "@/lib/store";
import type { Role, Thread } from "@/lib/types";
import { ago, cn } from "@/lib/utils";
import { lastMessageOf, otherPartyId, previewOf } from "./helpers";

export function ThreadList({
  threads,
  activeId,
  activeVisible,
  me,
  role,
  typing,
  onOpen,
  className,
}: {
  threads: Thread[];
  activeId?: string;
  /** The active conversation is on screen (desktop, or opened on mobile) */
  activeVisible: boolean;
  me: string;
  role: Role;
  typing: Record<string, boolean>;
  onOpen: (id: string) => void;
  className?: string;
}) {
  const router = useRouter();
  const projects = useDemo((s) => s.projects);
  const authors = useDemo((s) => s.authors);
  const illustrators = useDemo((s) => s.illustrators);
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return threads
      .map((t) => ({
        t,
        project: projects.find((p) => p.id === t.projectId),
        other: findUser({ authors, illustrators }, otherPartyId(t, me)),
      }))
      .filter(
        ({ project, other }) =>
          !term ||
          [project?.title ?? "", displayName(other), other?.name ?? ""].some((v) => v.toLowerCase().includes(term))
      );
  }, [threads, projects, authors, illustrators, me, q]);

  const start = role === "author" ? "/illustrators" : "/projects";

  return (
    <aside className={cn("min-h-0 flex-col bg-white", className)} aria-label="Conversations">
      <div className="flex h-[76px] shrink-0 items-center justify-between gap-3 border-b border-line px-card-sm">
        <h1 className="text-xl font-bold tracking-tight text-ink">Messages</h1>
        <IconButton
          label="Start a conversation"
          onClick={() => router.push(start)}
          className="size-10 rounded-xl bg-brand-600 text-white shadow-[0_1px_2px_rgb(16_24_40/0.12)] hover:bg-brand-700 hover:text-white"
        >
          <SquarePen className="size-[18px]" />
        </IconButton>
      </div>

      <div className="shrink-0 px-4 pb-2 pt-4">
        <label className="relative block">
          <span className="sr-only">Search conversations</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQ("")}
            placeholder="Search by project or person"
            className="h-10 w-full rounded-full border border-line bg-canvas/70 pl-10 pr-9 text-sm text-ink transition-[border-color,box-shadow,background-color] placeholder:text-faint focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-100"
          />
          {q && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQ("")}
              className="absolute right-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-line hover:text-ink"
            >
              <X className="size-3.5" />
            </button>
          )}
        </label>
      </div>

      <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-3 pt-1">
        {threads.length === 0 && (
          <li className="px-card py-10 text-center text-sm text-balance text-muted">Your project conversations will appear here.</li>
        )}
        {threads.length > 0 && rows.length === 0 && (
          <li className="px-4 py-10 text-center">
            <p className="text-sm font-semibold text-ink">No conversations match “{q.trim()}”</p>
            <button type="button" onClick={() => setQ("")} className="mt-2 text-meta font-semibold text-brand-700 hover:underline">
              Clear search
            </button>
          </li>
        )}
        {rows.map(({ t, project, other }) => {
          const active = activeVisible && t.id === activeId;
          const last = lastMessageOf(t);
          const preview = previewOf(last, me);
          const unread = active ? 0 : unreadIn(t, me);
          const isTyping = !!typing[t.id];
          return (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => onOpen(t.id)}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition-colors",
                  active ? "bg-brand-50" : "hover:bg-canvas"
                )}
              >
                <span className="relative mt-0.5 shrink-0">
                  <span className="relative block size-12 overflow-hidden rounded-full bg-canvas">
                    {project && <Art src={project.cover} position={project.coverPosition} />}
                  </span>
                  {other && (
                    <span className="absolute -bottom-1 -right-1 rounded-full bg-white p-[2px]">
                      <Avatar spec={other.avatar} name={displayName(other)} size={20} />
                    </span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-body font-semibold text-ink">{project?.title ?? "Project"}</span>
                    {last && (
                      <span className={cn("shrink-0 text-xs", unread ? "font-semibold text-brand-700" : "text-faint")}>
                        {ago(last.at)}
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block truncate text-meta font-medium text-ink-2">{displayName(other)}</span>
                  <span className="mt-0.5 flex items-center gap-2">
                    {isTyping ? (
                      <span className="truncate text-meta font-medium text-brand-700">typing…</span>
                    ) : (
                      <span
                        className={cn(
                          "truncate text-meta",
                          preview.system && "italic",
                          unread ? "font-medium text-ink" : "text-muted"
                        )}
                      >
                        {preview.text}
                      </span>
                    )}
                    {unread > 1 ? (
                      <span className="ml-auto flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">
                        {unread > 9 ? "9+" : unread}
                      </span>
                    ) : unread === 1 ? (
                      <span className="ml-auto size-2 shrink-0 rounded-full bg-brand-500" aria-label="Unread" />
                    ) : null}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
