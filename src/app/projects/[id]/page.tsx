"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, BookOpen, BookX, CalendarDays, Layers, MapPin, Palette, UsersRound, Wallet } from "lucide-react";
import { Art, Avatar } from "@/components/Art";
import { ProjectCard } from "@/components/cards";
import { dueLabel, mediumDate } from "@/components/projects/helpers";
import { ApplicationsSection, InvitedSection } from "@/components/projects/OwnerSections";
import { AdminModerationBar, InvitationBanner, OwnerStatusNotice } from "@/components/projects/ProjectNotices";
import { ProjectSidebar } from "@/components/projects/ProjectSidebar";
import { ButtonLink, Card, Tag } from "@/components/ui";
import { ART } from "@/lib/art";
import { useDemo, useMe } from "@/lib/store";
import type { Author } from "@/lib/types";
import { agoLong, budgetLabel, cn, daysUntil, longDate, monthYear, usePageTitle } from "@/lib/utils";

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const projects = useDemo((s) => s.projects);
  const authors = useDemo((s) => s.authors);
  const invitations = useDemo((s) => s.invitations);
  const { role, userId, illustrator, isAdmin } = useMe();

  const project = useMemo(() => projects.find((p) => p.id === id), [projects, id]);
  const author = useMemo(() => authors.find((a) => a.id === project?.authorId), [authors, project?.authorId]);
  const isOwner = !!project && role === "author" && project.authorId === userId;
  const canSee = !!project && (project.status === "approved" || isOwner || isAdmin);
  usePageTitle(canSee && project ? project.title : "Project not available");

  const pendingInvite = useMemo(
    () =>
      illustrator
        ? invitations.find((i) => i.projectId === id && i.illustratorId === illustrator.id && i.status === "pending")
        : undefined,
    [invitations, id, illustrator]
  );

  const similar = useMemo(() => {
    if (!project) return [];
    return projects
      .filter((p) => p.id !== project.id && p.status === "approved" && (p.genre === project.genre || p.style === project.style))
      .map((p) => ({ p, score: (p.genre === project.genre ? 2 : 0) + (p.style === project.style ? 1 : 0) }))
      .sort((a, b) => b.score - a.score || b.p.createdAt.localeCompare(a.p.createdAt))
      .slice(0, 3)
      .map((x) => x.p);
  }, [projects, project]);

  if (!project || !canSee) return <Unavailable />;

  const liveByAuthor = projects.filter((p) => p.authorId === project.authorId && p.status === "approved").length;
  const days = daysUntil(project.deadline);

  return (
    <div className="page pb-24 pt-page">
      <BackLink />

      {(isAdmin || (isOwner && project.status !== "approved") || pendingInvite) && (
        <div className="mt-5 space-y-3">
          {isAdmin && <AdminModerationBar project={project} author={author} />}
          {isOwner && <OwnerStatusNotice status={project.status} />}
          {pendingInvite && <InvitationBanner invitation={pendingInvite} author={author} />}
        </div>
      )}

      <div className="relative mt-4 aspect-[16/10] overflow-hidden rounded-2xl bg-canvas sm:mt-5 sm:aspect-[2/1] sm:rounded-3xl lg:aspect-auto lg:h-[clamp(320px,34vw,560px)]">
        <Art src={project.cover} position={project.coverPosition} alt={`Cover artwork for ${project.title}`} eager />
        <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-black/5 sm:rounded-3xl" />
      </div>

      <div className="mt-6 grid gap-x-12 gap-y-8 sm:mt-8 sm:gap-y-10 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[minmax(0,1fr)_420px]">
        {/* Title block */}
        <header className="min-w-0 lg:col-start-1 lg:row-start-1">
          <h1 className="text-title-xl font-bold leading-[1.1] tracking-tight text-ink">{project.title}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-body text-muted">
            <span>{project.ageGroup}</span>
            <Dot />
            <span>{project.genre}</span>
            <Dot />
            <span>{project.style}</span>
          </p>
          {author && (
            <div className="mt-5 flex items-center gap-3">
              <Avatar spec={author.avatar} name={author.name} size={40} />
              <p className="text-sm leading-snug text-muted">
                <span className="block font-semibold text-ink">
                  {author.name}
                  {isOwner && <span className="font-normal text-muted"> (you)</span>}
                </span>
                <span className="block">
                  {author.location && `${author.location} · `}Posted {agoLong(project.createdAt)}
                </span>
              </p>
            </div>
          )}
        </header>

        {/* Sidebar: summary + role actions (comes right after the title on small screens) */}
        <aside className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="lg:sticky lg:top-24">
            <ProjectSidebar project={project} author={author} />
          </div>
        </aside>

        {/* Main column */}
        <div className="min-w-0 space-y-12 lg:col-start-1 lg:row-start-2">
          <section>
            <h2 className="text-lg font-bold text-ink">About the story</h2>
            <p className="mt-3 max-w-[68ch] whitespace-pre-line text-body leading-7 text-ink-2">{project.concept}</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-ink">Project details</h2>
            <ul role="list" className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
              <Detail icon={<UsersRound />} label="Age group" value={project.ageGroup} />
              <Detail icon={<Palette />} label="Illustration style" value={project.style} />
              <Detail icon={<BookOpen />} label="Genre" value={project.genre} />
              <Detail
                icon={<Wallet />}
                label="Budget range"
                value={budgetLabel(project.budgetMin, project.budgetMax)}
                sub="For the whole book"
              />
              <Detail
                icon={<CalendarDays />}
                label="Deadline"
                value={
                  <>
                    <span className="sm:hidden">{mediumDate(project.deadline)}</span>
                    <span className="hidden sm:inline">{longDate(project.deadline)}</span>
                  </>
                }
                sub={dueLabel(days)}
                warn={days <= 14}
              />
              <Detail icon={<Layers />} label="Pages" value={`${project.pages} pages`} sub="Illustrated pages" />
            </ul>
          </section>

          {isOwner && <ApplicationsSection project={project} />}
          {isOwner && <InvitedSection project={project} />}

          {!isOwner && author && <PostedBy author={author} live={liveByAuthor} />}
        </div>
      </div>

      {similar.length > 0 && (
        <section className="mt-20 border-t border-line pt-12">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink">More projects like this</h2>
              <p className="mt-1 text-sm text-muted">
                Same genre or illustration style as {project.title}.
              </p>
            </div>
            <Link
              href="/projects"
              className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
            >
              View all <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-grid lg:grid-cols-3">
            {similar.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/projects" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-2 hover:text-ink">
      <ArrowLeft className="size-4" />
      Back to Projects
    </Link>
  );
}

const Dot = () => <span aria-hidden className="size-1 rounded-full bg-faint" />;

function Detail({
  icon,
  label,
  value,
  sub,
  warn,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  sub?: string;
  warn?: boolean;
}) {
  return (
    <li className="flex items-center gap-2.5 rounded-xl border border-line bg-white p-3 sm:gap-3.5 sm:rounded-2xl sm:p-4">
      <span
        aria-hidden
        className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700 sm:size-10 sm:rounded-xl [&_svg]:size-4 sm:[&_svg]:size-5"
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-meta text-muted">{label}</p>
        <p className="mt-0.5 text-body font-semibold leading-snug text-ink">{value}</p>
        {sub && <p className={cn("mt-0.5 text-meta", warn ? "font-medium text-amber-700" : "text-muted")}>{sub}</p>}
      </div>
    </li>
  );
}

function PostedBy({ author, live }: { author: Author; live: number }) {
  return (
    <section>
      <h2 className="text-lg font-bold text-ink">Posted by</h2>
      <Card className="mt-4 p-card-sm sm:p-6">
        <div className="flex items-center gap-4">
          <Avatar spec={author.avatar} name={author.name} size={56} />
          <div className="min-w-0">
            <p className="text-lead font-bold text-ink">{author.name}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-meta text-muted">
              {author.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" />
                  {author.location}
                </span>
              )}
              <span>Author since {monthYear(author.joinedAt)}</span>
            </p>
          </div>
        </div>
        {author.bio && <p className="mt-4 text-body leading-relaxed text-ink-2">{author.bio}</p>}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <div className="flex flex-wrap gap-1.5">
            {author.genres.map((g) => (
              <Tag key={g}>{g}</Tag>
            ))}
          </div>
          <p className="text-meta text-muted">
            {live} live {live === 1 ? "project" : "projects"}
          </p>
        </div>
      </Card>
    </section>
  );
}

/** Unknown id, or a project this viewer can't see (in review, hidden or removed). */
function Unavailable() {
  const projects = useDemo((s) => s.projects);
  const open = useMemo(
    () =>
      projects
        .filter((p) => p.status === "approved")
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 3),
    [projects]
  );
  return (
    <div className="page pb-24 pt-page">
      <BackLink />
      <section className="mt-6 grid animate-fade-up overflow-hidden rounded-3xl border border-line bg-white shadow-card md:grid-cols-2">
        <div className="relative aspect-[16/9] bg-canvas md:order-2 md:aspect-auto md:min-h-80">
          <Art src={ART.floatingCastle.src} position="50% 40%" alt="" eager />
        </div>
        <div className="flex flex-col items-start justify-center p-card sm:p-10 lg:p-12">
          <span className="flex size-11 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <BookX className="size-5" />
          </span>
          <h1 className="mt-5 text-title font-bold leading-tight tracking-tight text-ink">
            This project isn&apos;t available
          </h1>
          <p className="mt-2 max-w-md text-body leading-relaxed text-muted">
            It may still be waiting for an admin to review it, it may have been hidden, or the link may be wrong.
          </p>
          <ButtonLink href="/projects" className="mt-6">
            Browse Projects
            <ArrowRight className="size-4" />
          </ButtonLink>
        </div>
      </section>

      {open.length > 0 && (
        <section className="mt-14">
          <h2 className="text-lg font-bold text-ink">Open projects you might like</h2>
          <div className="mt-5 grid grid-cols-2 gap-grid lg:grid-cols-3">
            {open.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

