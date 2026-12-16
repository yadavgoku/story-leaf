"use client";

import { useMemo, useState } from "react";
import { CircleCheck, Info, Mail, Send } from "lucide-react";
import { Art, Avatar } from "@/components/Art";
import { AvailabilityBadge } from "@/components/cards";
import { Button, ButtonLink, EmptyState, Field, Modal, StatusBadge, Textarea } from "@/components/ui";
import { useDemo, useMe } from "@/lib/store";
import type { Illustrator, Project } from "@/lib/types";
import { budgetLabel, cn, rateLabel, shortDate } from "@/lib/utils";

const MAX_MESSAGE = 500;

export const firstNameOf = (i: Pick<Illustrator, "name" | "displayName">) =>
  i.name.trim().split(/\s+/)[0] || i.displayName;

const noteFor = (i: Illustrator, p?: Project) =>
  p ? `Hi ${firstNameOf(i)}, I love your portfolio. Would you be interested in illustrating ${p.title}?` : "";

/**
 * Author invites an illustrator to one of their book projects.
 * Mounted only while open, so every opening starts from fresh data.
 */
export function InviteModal({
  illustrator,
  open,
  onClose,
}: {
  illustrator: Illustrator;
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;
  return <InviteDialog illustrator={illustrator} onClose={onClose} />;
}

function InviteDialog({ illustrator: ill, onClose }: { illustrator: Illustrator; onClose: () => void }) {
  const { author } = useMe();
  const projects = useDemo((s) => s.projects);
  const invitations = useDemo((s) => s.invitations);
  const applications = useDemo((s) => s.applications);
  const inviteIllustrator = useDemo((s) => s.inviteIllustrator);

  const mine = useMemo(() => {
    if (!author) return [];
    const rank = (p: Project) => (p.status === "approved" ? 0 : 1);
    return projects
      .filter((p) => p.authorId === author.id && (p.status === "approved" || p.status === "pending"))
      .sort((a, b) => rank(a) - rank(b) || b.createdAt.localeCompare(a.createdAt));
  }, [projects, author]);

  /** Why a project can't be picked for this illustrator, if it can't */
  const blocked = useMemo(() => {
    const m = new Map<string, string>();
    for (const a of applications) if (a.illustratorId === ill.id) m.set(a.projectId, "Already applied");
    for (const v of invitations) if (v.illustratorId === ill.id) m.set(v.projectId, "Already invited");
    return m;
  }, [applications, invitations, ill.id]);

  const firstOpen = mine.find((p) => !blocked.has(p.id));
  const [selectedId, setSelectedId] = useState<string | null>(firstOpen?.id ?? null);
  const [message, setMessage] = useState(() => noteFor(ill, firstOpen));
  const selected = mine.find((p) => p.id === selectedId && !blocked.has(p.id));
  const first = firstNameOf(ill);

  const pick = (p: Project) => {
    if (blocked.has(p.id) || p.id === selectedId) return;
    const prev = mine.find((x) => x.id === selectedId);
    setMessage((m) => {
      // Untouched note: rewrite it. Edited note: just swap the project title.
      if (!prev || !m.trim() || m === noteFor(ill, prev)) return noteFor(ill, p);
      return m.split(prev.title).join(p.title);
    });
    setSelectedId(p.id);
  };

  const send = () => {
    if (!selected || !message.trim()) return;
    inviteIllustrator({ projectId: selected.id, illustratorId: ill.id, message: message.trim() });
    onClose();
  };

  const allUsed = mine.length > 0 && !firstOpen;

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={`Invite ${ill.displayName}`}
      description={`Pick one of your book projects and add a short note for ${first}.`}
      footer={
        mine.length > 0 ? (
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={send} disabled={!selected || !message.trim()}>
              <Send className="size-4" />
              Send Invitation
            </Button>
          </>
        ) : undefined
      }
    >
      {/* Who is being invited */}
      <div className="flex items-center gap-3.5 rounded-2xl bg-canvas p-3.5">
        <Avatar spec={ill.avatar} name={ill.displayName} size={48} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-body font-semibold text-ink">{ill.displayName}</p>
          <p className="truncate text-meta text-muted">
            {[...ill.styles.slice(0, 2), rateLabel(ill.rateMin, ill.rateMax)].join(" · ")}
          </p>
        </div>
        <span className="hidden sm:block">
          <AvailabilityBadge illustrator={ill} short />
        </span>
      </div>

      {!author ? (
        <EmptyState
          className="mt-5"
          title="Sign in as an author to invite illustrators"
          text="Invitations are sent from one of your book projects."
          action={<ButtonLink href="/signup?role=author">Sign Up as an Author</ButtonLink>}
        />
      ) : mine.length === 0 ? (
        <EmptyState
          className="mt-5"
          title="Post a project first"
          text={`Invitations belong to a book project. Post yours, then invite ${first} to it.`}
          action={<ButtonLink href="/projects/new">Post a Project</ButtonLink>}
        />
      ) : (
        <>
          <div className="mt-6 flex items-baseline justify-between gap-3">
            <p className="text-sm font-semibold text-ink-2">Choose a project</p>
            <p className="text-xs text-faint">
              {mine.length} project{mine.length === 1 ? "" : "s"}
            </p>
          </div>
          <div role="radiogroup" aria-label="Your projects" className="mt-2.5 space-y-2.5">
            {mine.map((p) => {
              const reason = blocked.get(p.id);
              const on = selected?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-disabled={!!reason}
                  onClick={() => pick(p)}
                  className={cn(
                    "flex w-full items-center gap-3.5 rounded-xl border p-2.5 pr-4 text-left transition-colors",
                    reason
                      ? "cursor-default border-line bg-canvas/60"
                      : on
                        ? "border-brand-600 bg-brand-50/60 ring-1 ring-brand-600"
                        : "border-line-strong bg-white hover:border-ink-2/40 hover:bg-canvas/60"
                  )}
                >
                  <span className={cn("relative size-16 shrink-0 overflow-hidden rounded-lg bg-canvas", reason && "opacity-60")}>
                    <Art src={p.cover} position={p.coverPosition} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className={cn("text-body font-semibold leading-snug", reason ? "text-muted" : "text-ink")}>
                        {p.title}
                      </span>
                      {p.status !== "approved" && <StatusBadge status={p.status} className="shrink-0" />}
                    </span>
                    <span className="mt-0.5 block text-meta leading-snug text-muted sm:truncate">
                      {p.ageGroup} · {p.style} · {budgetLabel(p.budgetMin, p.budgetMax)} · Due {shortDate(p.deadline)}
                    </span>
                    {reason && (
                      <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-brand-700">
                        <CircleCheck className="size-3.5" />
                        {reason}
                      </span>
                    )}
                  </span>
                  {!reason && (
                    <span
                      aria-hidden
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                        on ? "border-brand-600" : "border-line-strong"
                      )}
                    >
                      {on && <span className="size-2.5 rounded-full bg-brand-600" />}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {allUsed ? (
            <p className="mt-5 flex items-start gap-2 rounded-xl bg-canvas px-3.5 py-3 text-meta text-ink-2">
              <Info className="mt-px size-4 shrink-0 text-muted" />
              {first} is already on every one of your projects. Reply to them in Messages, or post a new project.
            </p>
          ) : (
            <>
              <Field
                label="Message"
                htmlFor="invite-message"
                aside={`${message.length}/${MAX_MESSAGE}`}
                className="mt-6"
              >
                <Textarea
                  id="invite-message"
                  rows={4}
                  maxLength={MAX_MESSAGE}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={`Say hello to ${first} and what drew you to their work.`}
                />
              </Field>
              <p className="mt-3 flex items-start gap-2 text-meta leading-snug text-muted">
                {selected?.status === "pending" ? (
                  <>
                    <Info className="mt-px size-4 shrink-0" />
                    This project is still in review. {first} can read your note now and see the full brief once it is
                    live.
                  </>
                ) : (
                  <>
                    <Mail className="mt-px size-4 shrink-0" />
                    {first} gets an email and a notification, and your conversation opens in Messages.
                  </>
                )}
              </p>
            </>
          )}
        </>
      )}
    </Modal>
  );
}
