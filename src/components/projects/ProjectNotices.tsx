"use client";

import type { ReactNode } from "react";
import { Ban, Check, Clock, EyeOff, ShieldCheck, Trash2, X } from "lucide-react";
import { Avatar } from "@/components/Art";
import { Button, StatusBadge } from "@/components/ui";
import { useDemo } from "@/lib/store";
import type { Author, Invitation, ModStatus, Project } from "@/lib/types";
import { agoLong, cn } from "@/lib/utils";

const ADMIN_TEXT: Record<ModStatus, string> = {
  approved: "Live and visible to illustrators.",
  pending: "Waiting for review. Illustrators can't see it yet.",
  hidden: "Hidden from illustrators. The author can still see it.",
  removed: "Removed from the platform. Only admins can see it.",
};

/** Admin-only bar: approve, hide or remove this project. */
export function AdminModerationBar({ project, author }: { project: Project; author?: Author }) {
  const moderate = useDemo((s) => s.moderate);
  const s = project.status;
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-line bg-canvas p-4 sm:flex-row sm:items-center sm:justify-between sm:pl-5">
      <div className="flex min-w-0 items-center gap-3.5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-ink-2 shadow-card">
          <ShieldCheck className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
            Admin moderation
            <StatusBadge status={s} />
          </p>
          <p className="mt-0.5 text-meta text-muted">
            {ADMIN_TEXT[s]}
            {author && <span className="hidden sm:inline"> Posted by {author.name}.</span>}
          </p>
        </div>
      </div>
      <div className="grid shrink-0 grid-cols-3 gap-2 sm:flex">
        <Button size="sm" onClick={() => moderate("project", project.id, "approved")} disabled={s === "approved"}>
          <Check className="size-4" />
          Approve
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => moderate("project", project.id, "hidden")}
          disabled={s === "hidden"}
        >
          <EyeOff className="size-4" />
          Hide
        </Button>
        <Button
          size="sm"
          variant="danger"
          onClick={() => moderate("project", project.id, "removed")}
          disabled={s === "removed"}
        >
          <Trash2 className="size-4" />
          Remove
        </Button>
      </div>
    </div>
  );
}

const OWNER_NOTICE: Partial<Record<ModStatus, { icon: ReactNode; title: string; text: string; tone: string; iconTone: string }>> = {
  pending: {
    icon: <Clock className="size-5" />,
    title: "Waiting for approval",
    text: "An admin reviews new projects before illustrators can see them. You'll get a notification when it's live.",
    tone: "border-amber-200 bg-amber-50",
    iconTone: "bg-amber-100 text-amber-700",
  },
  hidden: {
    icon: <EyeOff className="size-5" />,
    title: "Hidden by an admin",
    text: "Illustrators can't see this project right now. Check your notifications for details.",
    tone: "border-line bg-canvas",
    iconTone: "bg-white text-ink-2 shadow-card",
  },
  removed: {
    icon: <Ban className="size-5" />,
    title: "This project was removed",
    text: "It didn't meet the community guidelines, so illustrators can no longer see it.",
    tone: "border-red-200 bg-red-50",
    iconTone: "bg-red-100 text-red-700",
  },
};

/** Shown to the owner while the project isn't live. */
export function OwnerStatusNotice({ status }: { status: ModStatus }) {
  const n = OWNER_NOTICE[status];
  if (!n) return null;
  return (
    <div role="status" className={cn("flex items-start gap-3.5 rounded-2xl border p-4 sm:items-center sm:pl-5", n.tone)}>
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", n.iconTone)}>{n.icon}</span>
      <div>
        <p className="text-sm font-semibold text-ink">{n.title}</p>
        <p className="mt-0.5 text-meta leading-snug text-ink-2">{n.text}</p>
      </div>
    </div>
  );
}

/** Pending invitation for the signed-in illustrator, with Accept / Decline. */
export function InvitationBanner({ invitation, author }: { invitation: Invitation; author?: Author }) {
  const respond = useDemo((s) => s.respondToInvitation);
  const name = author?.name ?? "The author";
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-brand-200 bg-brand-50/70 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5">
      <div className="flex min-w-0 flex-1 items-start gap-3.5">
        <Avatar spec={author?.avatar} name={name} size={44} ring />
        <div className="min-w-0">
          <p className="text-body font-semibold text-ink">{name} invited you to this project</p>
          {invitation.message && (
            <p className="mt-1 text-sm leading-relaxed text-ink-2">“{invitation.message}”</p>
          )}
          <p className="mt-1 text-xs text-muted">{agoLong(invitation.createdAt)}</p>
        </div>
      </div>
      <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex">
        <Button variant="secondary" onClick={() => respond(invitation.id, "declined")}>
          <X className="size-4" />
          Decline
        </Button>
        <Button onClick={() => respond(invitation.id, "accepted")}>
          <Check className="size-4" />
          Accept
        </Button>
      </div>
    </div>
  );
}
