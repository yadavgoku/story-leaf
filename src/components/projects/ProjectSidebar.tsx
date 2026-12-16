"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  CircleCheck,
  FileText,
  Heart,
  MessageCircle,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { Badge, Button, ButtonLink, Card, StatusBadge } from "@/components/ui";
import { useDemo, useMe } from "@/lib/store";
import type { Author, Project } from "@/lib/types";
import { agoLong, budgetLabel, cn, daysUntil, fullMoney, shortDate } from "@/lib/utils";
import { ApplyModal } from "./ApplyModal";
import { MY_APPLICATION, dueLabel, firstName, threadHref } from "./helpers";
import { SaveButton } from "./SaveButton";

/** Sticky summary card on the project page with the actions for the current role. */
export function ProjectSidebar({ project, author }: { project: Project; author?: Author }) {
  const { role, userId, illustrator, isAdmin } = useMe();
  const applications = useDemo((s) => s.applications);
  const invitations = useDemo((s) => s.invitations);
  const [applying, setApplying] = useState(false);

  const apps = useMemo(() => applications.filter((a) => a.projectId === project.id), [applications, project.id]);
  const invs = useMemo(() => invitations.filter((i) => i.projectId === project.id), [invitations, project.id]);
  const isOwner = role === "author" && project.authorId === userId;
  const myApp = illustrator ? apps.find((a) => a.illustratorId === illustrator.id) : undefined;
  const myInv = illustrator ? invs.find((i) => i.illustratorId === illustrator.id) : undefined;
  const authorFirst = author ? firstName(author.name) : "The author";
  const days = daysUntil(project.deadline);
  const fresh = apps.filter((a) => a.status === "new").length;

  let actions: ReactNode;
  if (isAdmin) {
    actions = (
      <>
        <ButtonLink href="/admin/moderation" variant="secondary" size="lg" className="w-full">
          <ShieldCheck className="size-[18px]" />
          Moderation Queue
        </ButtonLink>
        <Note>You&apos;re viewing as an admin. Illustrators see “Apply to Project” here.</Note>
      </>
    );
  } else if (isOwner) {
    actions = (
      <>
        <ButtonLink href="/illustrators" size="lg" className="w-full">
          <UserPlus className="size-[18px]" />
          Invite Illustrators
        </ButtonLink>
        <SaveButton projectId={project.id} className="w-full" />
        <Note>
          {project.status === "approved"
            ? "Illustrators can see this project and apply."
            : "Illustrators can apply once an admin approves this project."}
        </Note>
      </>
    );
  } else if (illustrator) {
    if (myApp) {
      const meta = MY_APPLICATION[myApp.status];
      actions = (
        <>
          <div
            className={cn(
              "rounded-xl border p-4",
              myApp.status === "declined" ? "border-line bg-canvas" : "border-brand-100 bg-brand-50/60"
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                <CircleCheck className={cn("size-5", myApp.status === "declined" ? "text-faint" : "text-brand-600")} />
                Application sent
              </p>
              <Badge tone={meta.tone} dot>
                {meta.label}
              </Badge>
            </div>
            <p className="mt-2 text-meta text-muted">
              Your quote <span className="font-semibold text-ink">{fullMoney(myApp.quote)}</span>
              <span aria-hidden> · </span>
              {agoLong(myApp.createdAt)}
            </p>
          </div>
          <ButtonLink href={threadHref(project.id, illustrator.id)} size="lg" className="w-full">
            <MessageCircle className="size-[18px]" />
            Open Conversation
          </ButtonLink>
          <SaveButton projectId={project.id} className="w-full" />
        </>
      );
    } else {
      actions = (
        <>
          {myInv?.status === "accepted" && (
            <div className="rounded-xl border border-brand-100 bg-brand-50/60 p-4 text-meta leading-relaxed text-ink-2">
              <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                <CircleCheck className="size-5 text-brand-600" />
                Invitation accepted
              </p>
              <p className="mt-1.5">Send {authorFirst} your quote and a few samples to apply.</p>
              <Link
                href={threadHref(project.id, illustrator.id)}
                className="mt-2 inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"
              >
                Open conversation <ArrowRight className="size-3.5" />
              </Link>
            </div>
          )}
          {myInv?.status === "declined" && (
            <p className="rounded-xl bg-canvas p-3.5 text-meta text-muted">
              You declined {authorFirst}&apos;s invitation. You can still apply.
            </p>
          )}
          <Button size="lg" className="w-full" onClick={() => setApplying(true)}>
            Apply to Project
            <ArrowRight className="size-[18px]" />
          </Button>
          <SaveButton projectId={project.id} className="w-full" />
          <Note>{authorFirst} gets an email and can reply in Messages.</Note>
        </>
      );
    }
  } else if (role === "author") {
    actions = (
      <>
        <SaveButton projectId={project.id} className="w-full" />
        <Note>
          Only illustrators can apply.{" "}
          <Link href="/projects/new" className="font-semibold text-brand-700 hover:underline">
            Post your own project
          </Link>
        </Note>
      </>
    );
  } else {
    actions = (
      <>
        <ButtonLink href="/signup?role=illustrator" size="lg" className="w-full">
          Sign up to Apply
          <ArrowRight className="size-[18px]" />
        </ButtonLink>
        <SaveButton projectId={project.id} className="w-full" />
        <Note>
          Already have an account?{" "}
          <Link href="/signin" className="font-semibold text-brand-700 hover:underline">
            Sign in
          </Link>
        </Note>
      </>
    );
  }

  return (
    <>
      <Card className="p-card">
        {isOwner && (
          <div className="mb-5 flex items-center justify-between gap-3 border-b border-line pb-4">
            <p className="text-sm font-semibold text-ink">Your project</p>
            <StatusBadge status={project.status} />
          </div>
        )}
        <p className="text-meta font-medium text-muted">Budget range</p>
        <p className="mt-1 text-stat font-bold leading-tight tracking-tight text-ink">
          {budgetLabel(project.budgetMin, project.budgetMax)}
        </p>
        <p className="mt-0.5 text-meta text-muted">For {project.pages} illustrated pages</p>

        <dl className="mt-5 divide-y divide-line border-y border-line">
          <Stat icon={<CalendarDays />} label="Deadline">
            <span className={cn("mr-2 text-meta font-medium", days <= 14 ? "text-amber-700" : "text-muted")}>
              {dueLabel(days)}
            </span>
            {shortDate(project.deadline)}
          </Stat>
          {isOwner ? (
            <Stat icon={<FileText />} label="Applications" href="#applications">
              {fresh > 0 && (
                <Badge tone="blue" className="mr-2">
                  {fresh} new
                </Badge>
              )}
              {apps.length}
            </Stat>
          ) : (
            <Stat icon={<FileText />} label="Applications">
              {apps.length}
            </Stat>
          )}
          {isOwner && (
            <Stat icon={<UserPlus />} label="Invited">
              {invs.length}
            </Stat>
          )}
          <Stat icon={<Heart />} label="Saves">
            {project.saves}
          </Stat>
        </dl>

        <div className="mt-5 space-y-3">{actions}</div>
      </Card>

      {applying && illustrator && (
        <ApplyModal project={project} author={author} illustrator={illustrator} onClose={() => setApplying(false)} />
      )}
    </>
  );
}

/** One row of the summary list. With `href` the whole row becomes a link (stretched over the row). */
function Stat({ icon, label, href, children }: { icon: ReactNode; label: string; href?: string; children: ReactNode }) {
  return (
    <div className={cn("relative flex items-center justify-between gap-3 py-3 text-sm", href && "group/st")}>
      <dt className="flex items-center gap-2.5 text-muted [&_svg]:size-4">
        {icon}
        {label}
      </dt>
      <dd className="flex items-center font-semibold text-ink">
        {href ? (
          <a
            href={href}
            aria-label={`${label}: view all`}
            className="flex items-center outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-brand-500"
          >
            {children}
            <ChevronRight className="-mr-1 ml-1 size-4 text-faint transition-transform group-hover/st:translate-x-0.5" />
          </a>
        ) : (
          children
        )}
      </dd>
    </div>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <p className="pt-1 text-center text-meta leading-snug text-muted">{children}</p>;
}
