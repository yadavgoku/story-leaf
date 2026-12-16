"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Check, CircleCheck, Expand, Inbox, ListPlus, MessageCircle, UserPlus, X } from "lucide-react";
import { Art, Avatar } from "@/components/Art";
import { Lightbox } from "@/components/Lightbox";
import { Badge, Button, ButtonLink, Card, EmptyState, StatusBadge } from "@/components/ui";
import { ART_BY_SRC } from "@/lib/art";
import { useDemo } from "@/lib/store";
import type { Application, Illustrator, Project } from "@/lib/types";
import { agoLong, cn, fullMoney } from "@/lib/utils";
import { COVER_FOCUS, INVITATION_META, threadHref } from "./helpers";

type Viewer = { images: { src: string; title?: string }[]; index: number } | null;

/** The project owner's list of applications: shortlist, accept, decline, message. */
export function ApplicationsSection({ project }: { project: Project }) {
  const applications = useDemo((s) => s.applications);
  const illustrators = useDemo((s) => s.illustrators);
  const [viewer, setViewer] = useState<Viewer>(null);

  const apps = useMemo(
    () =>
      applications
        .filter((a) => a.projectId === project.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [applications, project.id]
  );
  const fresh = apps.filter((a) => a.status === "new").length;

  return (
    <section id="applications">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <div>
          <h2 className="flex items-center gap-2.5 text-lg font-bold text-ink">
            Applications
            <span className="rounded-full bg-sand px-2 py-0.5 text-xs font-bold text-ink-2">{apps.length}</span>
            {fresh > 0 && <Badge tone="blue">{fresh} new</Badge>}
          </h2>
          <p className="mt-1 text-sm text-muted">Shortlist, accept or decline. Each illustrator gets an email.</p>
        </div>
      </div>

      {apps.length ? (
        <div className="mt-4 space-y-4">
          {apps.map((a) => {
            const ill = illustrators.find((i) => i.id === a.illustratorId);
            if (!ill) return null;
            return (
              <ApplicationCard
                key={a.id}
                app={a}
                illustrator={ill}
                onOpen={(index) =>
                  setViewer({
                    index,
                    images: a.samples.map((src) => ({
                      src,
                      title: ill.portfolio.find((p) => p.src === src)?.title ?? ART_BY_SRC[src]?.alt,
                    })),
                  })
                }
              />
            );
          })}
        </div>
      ) : (
        <EmptyState
          className="mt-4"
          icon={<Inbox />}
          title="No applications yet"
          text={
            project.status === "approved"
              ? "Illustrators can apply now. You can also invite illustrators whose style you like."
              : "Illustrators can apply once an admin approves your project. You can invite illustrators in the meantime."
          }
          action={
            <ButtonLink href="/illustrators" variant="secondary">
              <UserPlus className="size-4" />
              Find Illustrators
            </ButtonLink>
          }
        />
      )}

      <Lightbox
        images={viewer?.images ?? []}
        index={viewer?.index ?? null}
        onIndex={(i) => setViewer((v) => (i === null || !v ? null : { ...v, index: i }))}
      />
    </section>
  );
}

function ApplicationCard({
  app: a,
  illustrator: ill,
  onOpen,
}: {
  app: Application;
  illustrator: Illustrator;
  onOpen: (index: number) => void;
}) {
  const setStatus = useDemo((s) => s.setApplicationStatus);
  const href = `/illustrators/${ill.id}`;
  const open = a.status === "new" || a.status === "shortlisted";
  return (
    <Card className={cn("p-card-sm sm:p-6", a.status === "declined" && "bg-canvas/40")}>
      <div className="flex items-start gap-3.5 sm:gap-4">
        <Link href={href} className="shrink-0 rounded-full">
          <Avatar spec={ill.avatar} name={ill.displayName} size={48} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <Link href={href} className="text-body font-bold text-ink hover:text-brand-700">
              {ill.displayName}
            </Link>
            <StatusBadge status={a.status} />
          </div>
          <p className="mt-0.5 truncate text-meta text-muted">
            {ill.tagline}
            <span className="hidden sm:inline">
              <span aria-hidden> · </span>
              {agoLong(a.createdAt)}
            </span>
          </p>
          <p className="mt-1 text-meta text-muted sm:hidden">
            Quote <span className="text-sm font-bold text-ink">{fullMoney(a.quote)}</span>
            <span aria-hidden> · </span>
            {agoLong(a.createdAt)}
          </p>
        </div>
        <div className="hidden shrink-0 text-right sm:block">
          <p className="text-lead font-bold tracking-tight text-ink">{fullMoney(a.quote)}</p>
          <p className="text-xs text-muted">Quote</p>
        </div>
      </div>

      <p className="mt-4 text-body leading-relaxed text-ink-2">{a.message}</p>

      {a.samples.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2.5">
          {a.samples.map((src, k) => (
            <button
              key={`${src}-${k}`}
              type="button"
              onClick={() => onOpen(k)}
              aria-label={`View sample ${k + 1} from ${ill.displayName}`}
              className="group/t relative h-20 w-28 overflow-hidden rounded-xl bg-canvas ring-1 ring-line sm:h-24 sm:w-32"
            >
              <Art src={src} alt="" position={COVER_FOCUS[src]} className="transition duration-300 group-hover/t:scale-[1.05]" />
              <span className="absolute inset-0 flex items-center justify-center bg-ink/0 text-white opacity-0 transition group-hover/t:bg-ink/25 group-hover/t:opacity-100">
                <Expand className="size-4" />
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Two even columns on phones (every button outlined so the grid reads evenly), one row from `sm` */}
      <div className="mt-5 grid grid-cols-2 gap-2 border-t border-line pt-4 sm:flex sm:flex-wrap sm:items-center">
        {open ? (
          <>
            {a.status === "new" && (
              <Button size="sm" variant="secondary" onClick={() => setStatus(a.id, "shortlisted")}>
                <ListPlus className="size-4" />
                Shortlist
              </Button>
            )}
            <Button size="sm" onClick={() => setStatus(a.id, "accepted")}>
              <Check className="size-4" />
              Accept
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setStatus(a.id, "declined")}
              className="max-sm:border max-sm:border-line-strong max-sm:bg-white"
            >
              <X className="size-4" />
              Decline
            </Button>
          </>
        ) : a.status === "accepted" ? (
          <p className="col-span-2 inline-flex items-center gap-1.5 py-1.5 text-sm font-semibold text-brand-700 sm:py-0">
            <CircleCheck className="size-4" />
            You accepted this application
          </p>
        ) : (
          <p className="col-span-2 py-1.5 text-sm text-muted sm:py-0">You declined this application</p>
        )}
        <ButtonLink
          href={threadHref(a.projectId, a.illustratorId)}
          size="sm"
          variant="secondary"
          className={cn("sm:ml-auto", a.status !== "new" && "col-span-2")}
        >
          <MessageCircle className="size-4" />
          Message
        </ButtonLink>
      </div>
    </Card>
  );
}

/** Illustrators the owner invited, with their reply. */
export function InvitedSection({ project }: { project: Project }) {
  const invitations = useDemo((s) => s.invitations);
  const illustrators = useDemo((s) => s.illustrators);
  const invs = useMemo(
    () =>
      invitations
        .filter((i) => i.projectId === project.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [invitations, project.id]
  );

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2.5 text-lg font-bold text-ink">
            Invited illustrators
            <span className="rounded-full bg-sand px-2 py-0.5 text-xs font-bold text-ink-2">{invs.length}</span>
          </h2>
          <p className="mt-1 text-sm text-muted">They get an email and can accept or decline.</p>
        </div>
        <ButtonLink href="/illustrators" size="sm" variant="secondary">
          <UserPlus className="size-4" />
          Invite More
        </ButtonLink>
      </div>

      {invs.length ? (
        <Card className="mt-4 divide-y divide-line">
          {invs.map((inv) => {
            const ill = illustrators.find((i) => i.id === inv.illustratorId);
            if (!ill) return null;
            const meta = INVITATION_META[inv.status];
            return (
              <div key={inv.id} className="flex items-center gap-3.5 px-4 py-3.5 sm:px-5">
                <Link href={`/illustrators/${ill.id}`} className="shrink-0 rounded-full">
                  <Avatar spec={ill.avatar} name={ill.displayName} size={40} />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/illustrators/${ill.id}`}
                    className="block truncate text-sm font-semibold text-ink hover:text-brand-700"
                  >
                    {ill.displayName}
                  </Link>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-meta text-muted">
                    <Badge tone={meta.tone} dot className="sm:hidden">
                      {meta.label}
                    </Badge>
                    Invited {agoLong(inv.createdAt)}
                  </p>
                </div>
                <Badge tone={meta.tone} dot className="hidden sm:inline-flex">
                  {meta.label}
                </Badge>
                <Link
                  href={threadHref(inv.projectId, inv.illustratorId)}
                  aria-label={`Message ${ill.displayName}`}
                  title="Message"
                  className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-canvas hover:text-ink"
                >
                  <MessageCircle className="size-[18px]" />
                </Link>
              </div>
            );
          })}
        </Card>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-line-strong px-card-sm py-card text-sm text-muted">
          You haven&apos;t invited anyone yet. Browse illustrators by style, price and availability, then invite the ones
          you like.
        </div>
      )}
    </section>
  );
}
