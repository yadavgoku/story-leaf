"use client";

import Link from "next/link";
import { useMemo } from "react";
import { CalendarDays, ChevronRight, MapPin } from "lucide-react";
import { Art, Avatar } from "@/components/Art";
import { Modal, Tag } from "@/components/ui";
import { useDemo } from "@/lib/store";
import type { Author } from "@/lib/types";
import { budgetLabel, monthYear } from "@/lib/utils";
import { firstName } from "./helpers";

/** Authors have no public profile page in the MVP, so illustrators see it in a dialog. */
export function AuthorProfileModal({ author, open, onClose }: { author?: Author; open: boolean; onClose: () => void }) {
  const projects = useDemo((s) => s.projects);
  const live = useMemo(
    () => (author ? projects.filter((p) => p.authorId === author.id && p.status === "approved") : []),
    [projects, author]
  );
  if (!author) return null;
  return (
    <Modal open={open} onClose={onClose} title="Author profile" size="md">
      <div className="flex items-center gap-4">
        <Avatar spec={author.avatar} name={author.name} size={64} />
        <div className="min-w-0">
          <p className="text-lg font-bold tracking-tight text-ink">{author.name}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-muted">
            <span>Children&apos;s book author</span>
            {author.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" />
                {author.location}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3.5" />
              Joined {monthYear(author.joinedAt)}
            </span>
          </p>
        </div>
      </div>
      {author.bio && <p className="mt-5 text-body leading-relaxed text-ink-2">{author.bio}</p>}
      {author.genres.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {author.genres.map((g) => (
            <Tag key={g}>{g}</Tag>
          ))}
        </div>
      )}
      <h3 className="mt-6 text-sm font-bold text-ink">
        Projects by {firstName(author)} <span className="font-medium text-muted">({live.length})</span>
      </h3>
      {live.length === 0 ? (
        <p className="mt-2 text-sm text-muted">No live projects right now.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {live.map((p) => (
            <li key={p.id}>
              <Link
                href={`/projects/${p.id}`}
                onClick={onClose}
                className="group flex items-center gap-3 rounded-xl border border-line p-2 pr-3 transition-colors hover:border-line-strong hover:bg-canvas/60"
              >
                <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-canvas">
                  <Art src={p.cover} position={p.coverPosition} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">{p.title}</span>
                  <span className="block truncate text-xs text-muted">
                    {p.ageGroup} · {p.style} · {budgetLabel(p.budgetMin, p.budgetMax)}
                  </span>
                </span>
                <ChevronRight className="size-4 text-faint transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
