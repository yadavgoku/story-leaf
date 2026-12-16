"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  BookOpen,
  CalendarDays,
  ChevronRight,
  EyeOff,
  FileText,
  Heart,
  Hourglass,
  Inbox,
  MessageCircle,
  Plus,
  Search,
  Send,
} from "lucide-react";
import { Art, Avatar } from "@/components/Art";
import { AvailabilityBadge } from "@/components/cards";
import { ButtonLink, StatusBadge } from "@/components/ui";
import { findUser, unreadIn, useDemo, useFavourites } from "@/lib/store";
import type { Application, Author, Illustrator, Project } from "@/lib/types";
import { ART } from "@/lib/art";
import { agoLong, cn, daysUntil, fullMoney, shortDate } from "@/lib/utils";
import {
  ArtDot,
  CardEmpty,
  DashboardHeader,
  EmailCard,
  firstName,
  greeting,
  MessagesCard,
  MoreLink,
  plural,
  ProfileStatusBanner,
  SectionCard,
  StatTile,
} from "./parts";

export function AuthorDashboard({ author }: { author: Author }) {
  const projects = useDemo((s) => s.projects);
  const applications = useDemo((s) => s.applications);
  const invitations = useDemo((s) => s.invitations);
  const threads = useDemo((s) => s.threads);
  const illustrators = useDemo((s) => s.illustrators);
  const favs = useFavourites();

  const mine = useMemo(
    () =>
      projects
        .filter((p) => p.authorId === author.id && p.status !== "removed")
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [projects, author.id]
  );
  const myIds = useMemo(() => new Set(mine.map((p) => p.id)), [mine]);
  const apps = useMemo(
    () => applications.filter((a) => myIds.has(a.projectId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [applications, myIds]
  );
  const invs = useMemo(() => invitations.filter((i) => i.authorId === author.id), [invitations, author.id]);
  const unread = useMemo(() => {
    const open = threads.filter((t) => t.authorId === author.id && unreadIn(t, author.id) > 0);
    return {
      messages: open.reduce((n, t) => n + unreadIn(t, author.id), 0),
      threads: open.length,
      from: [...new Set(open.map((t) => t.illustratorId))],
    };
  }, [threads, author.id]);
  const saved = useMemo(
    () => favs.illustrators.map((id) => illustrators.find((i) => i.id === id && i.status === "approved")).filter((i): i is Illustrator => !!i),
    [favs.illustrators, illustrators]
  );

  const live = mine.filter((p) => p.status === "approved").length;
  const inReview = mine.filter((p) => p.status === "pending").length;
  const fresh = apps.filter((a) => a.status === "new").length;
  const accepted = invs.filter((i) => i.status === "accepted").length;
  const waiting = invs.filter((i) => i.status === "pending").length;

  /** Unique people as small avatars for the tile stacks */
  const people = (ids: string[]) =>
    [...new Set(ids)].flatMap((id) => {
      const u = findUser({ authors: [], illustrators }, id);
      return u && u.role === "illustrator"
        ? [{ key: id, node: <Avatar spec={u.avatar} name={u.displayName} size={28} /> }]
        : [];
    });

  const news = [
    fresh > 0 && plural(fresh, "new application"),
    unread.messages > 0 && plural(unread.messages, "unread message"),
  ].filter(Boolean);
  const subtitle = news.length
    ? `You have ${news.join(" and ")}.`
    : mine.length
      ? "You're all caught up. Here's how your book projects are doing."
      : "Post your first book project and illustrators can start applying.";

  return (
    <div className="page pb-28 pt-8 sm:pt-10">
      <DashboardHeader
        title={`${greeting()}, ${firstName(author.name)}`}
        subtitle={subtitle}
        art={{ src: ART.booksCastle.src, position: "100% 38%" }}
        actions={
          <>
            <ButtonLink href="/projects/new">
              <Plus className="size-4" /> Post a Project
            </ButtonLink>
            <ButtonLink href="/illustrators" variant="secondary">
              <Search className="size-4" /> Find Illustrators
            </ButtonLink>
          </>
        }
      />
      <ProfileStatusBanner status={author.status} role="author" />

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
        <StatTile
          icon={<BookOpen />}
          label="Live projects"
          value={live}
          note={inReview ? `${inReview} waiting for approval` : `${plural(mine.length, "project")} in total`}
          stack={mine
            .filter((p) => p.status === "approved")
            .map((p) => ({ key: p.id, node: <ArtDot src={p.cover} position={p.coverPosition} /> }))}
        />
        <StatTile
          icon={<FileText />}
          label="New applications"
          value={fresh}
          note={`${plural(apps.length, "application")} in total`}
          stack={people(apps.filter((a) => a.status === "new").map((a) => a.illustratorId))}
        />
        <StatTile
          icon={<Send />}
          label="Invitations sent"
          value={invs.length}
          note={invs.length ? `${accepted} accepted · ${waiting} waiting` : "Invite illustrators you like"}
          stack={people(invs.map((i) => i.illustratorId))}
        />
        <StatTile
          icon={<MessageCircle />}
          label="Unread messages"
          value={unread.messages}
          note={unread.threads ? `In ${plural(unread.threads, "conversation")}` : "You're all caught up"}
          stack={people(unread.from)}
        />
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          {/* Your projects */}
          <SectionCard
            id="projects"
            title="Your projects"
            subtitle={
              mine.length
                ? `${plural(live, "live project")}${inReview ? ` · ${inReview} in review` : ""}`
                : "Nothing posted yet"
            }
          >
            {mine.length === 0 ? (
              <CardEmpty
                icon={<BookOpen />}
                title="Post your first book project"
                text="Describe the story, age group, illustration style, budget and deadline. Illustrators apply once an admin approves it."
                action={
                  <ButtonLink href="/projects/new" size="sm">
                    <Plus className="size-4" /> Post a Project
                  </ButtonLink>
                }
              />
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {mine.map((p) => (
                  <ProjectRow
                    key={p.id}
                    project={p}
                    apps={apps.filter((a) => a.projectId === p.id)}
                    invited={invs.filter((i) => i.projectId === p.id).length}
                  />
                ))}
              </ul>
            )}
          </SectionCard>

          {/* Recent applications */}
          <SectionCard
            id="applications"
            title="Recent applications"
            subtitle={
              apps.length
                ? `${plural(apps.length, "application")} across ${plural(new Set(apps.map((a) => a.projectId)).size, "project")}`
                : "Applications from illustrators appear here"
            }
          >
            {apps.length === 0 ? (
              <CardEmpty
                icon={<Inbox />}
                title="No applications yet"
                text="Once a project is live, illustrators can apply with a quote and sample images. You'll get an email for each one."
              />
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {apps.slice(0, 5).map((a) => (
                  <ApplicationRow key={a.id} app={a} project={mine.find((p) => p.id === a.projectId)!} />
                ))}
              </ul>
            )}
          </SectionCard>
        </div>

        <aside className="flex min-w-0 flex-col gap-6">
          <MessagesCard userId={author.id} />

          <SectionCard
            title="Saved illustrators"
            subtitle={saved.length ? `${plural(saved.length, "illustrator")} on your shortlist` : "Your shortlist is empty"}
            action={saved.length ? <MoreLink href="/favourites">View all</MoreLink> : undefined}
          >
            {saved.length === 0 ? (
              <CardEmpty
                icon={<Heart />}
                title="Save illustrators you like"
                text="Tap the heart on any profile to keep a shortlist for your projects."
                action={
                  <ButtonLink href="/illustrators" size="sm" variant="secondary">
                    Browse Illustrators
                  </ButtonLink>
                }
              />
            ) : (
              <ul className="space-y-1 px-2.5 pb-3">
                {saved.slice(0, 3).map((i) => (
                  <li key={i.id}>
                    <Link
                      href={`/illustrators/${i.id}`}
                      className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-canvas"
                    >
                      <Avatar spec={i.avatar} name={i.displayName} size={44} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink group-hover:text-brand-700">
                          {i.displayName}
                        </span>
                        <span className="mt-0.5 block truncate text-meta text-muted">
                          {i.styles[0]} · ${i.rateMin}–${i.rateMax} / page
                        </span>
                      </span>
                      <span className="shrink-0">
                        <AvailabilityBadge illustrator={i} short />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <EmailCard userId={author.id} email={author.email} role="author" />
        </aside>
      </div>
    </div>
  );
}

/* ---------- rows ---------- */

function DeadlineCell({ deadline }: { deadline: string }) {
  const d = daysUntil(deadline);
  return (
    <div className="w-[92px]">
      <p className="text-sm font-semibold text-ink">{shortDate(deadline)}</p>
      <p className={cn("mt-0.5 text-xs", d <= 14 && d >= 0 ? "font-medium text-amber-700" : "text-muted")}>
        {d < 0 ? "Deadline passed" : d === 0 ? "Due today" : `${plural(d, "day")} left`}
      </p>
    </div>
  );
}

const statIcon = "size-3.5 shrink-0 text-faint";

function ProjectRow({ project: p, apps, invited }: { project: Project; apps: Application[]; invited: number }) {
  const fresh = apps.filter((a) => a.status === "new").length;
  const live = p.status === "approved";
  const href = `/projects/${p.id}#applications`;
  const notLive =
    p.status === "pending" ? (
      <span className="inline-flex items-start gap-1.5 text-meta font-medium leading-snug text-amber-700">
        <Hourglass className="mt-px size-4 shrink-0" /> Goes live once an admin approves it
      </span>
    ) : (
      <span className="inline-flex items-start gap-1.5 text-meta font-medium leading-snug text-muted">
        <EyeOff className="mt-px size-4 shrink-0" /> Hidden from illustrators for now
      </span>
    );

  return (
    <li>
      <Link href={href} className="group flex items-center gap-4 px-card-sm py-4 transition-colors hover:bg-canvas/70 sm:px-6">
        <div className="relative aspect-[4/3] w-[84px] shrink-0 overflow-hidden rounded-xl bg-canvas sm:w-[104px]">
          <Art
            src={p.cover}
            position={p.coverPosition}
            className="transition duration-500 ease-out group-hover:scale-[1.05]"
          />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-body font-bold text-ink transition-colors group-hover:text-brand-700">
            {p.title}
          </h3>
          <div className="mt-1.5 flex min-w-0 items-center gap-2">
            <StatusBadge status={p.status} className="shrink-0" />
            <span className="truncate text-meta text-muted">
              {p.ageGroup} · {p.style}
            </span>
          </div>
          {/* compact stats (below xl) */}
          <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-meta text-ink-2 xl:hidden">
            {live ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <FileText className={statIcon} />
                  <span className="font-semibold text-ink">{plural(apps.length, "application")}</span>
                  {fresh > 0 && <NewPill n={fresh} />}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Send className={statIcon} /> {invited} invited
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className={statIcon} /> Due {shortDate(p.deadline)}
                </span>
              </>
            ) : (
              notLive
            )}
          </div>
        </div>

        {/* aligned stats (xl and up) */}
        <div className="hidden shrink-0 items-center gap-4 xl:flex">
          {live ? (
            <>
              <div className="w-[100px]">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                  {apps.length}
                  {fresh > 0 && <NewPill n={fresh} />}
                </p>
                <p className="mt-0.5 text-xs text-muted">{apps.length === 1 ? "Application" : "Applications"}</p>
              </div>
              <div className="w-[56px]">
                <p className="text-sm font-semibold text-ink">{invited}</p>
                <p className="mt-0.5 text-xs text-muted">Invited</p>
              </div>
            </>
          ) : (
            <div className="w-[172px]">{notLive}</div>
          )}
          <DeadlineCell deadline={p.deadline} />
        </div>
        <ChevronRight className="hidden size-5 shrink-0 text-faint transition group-hover:translate-x-0.5 group-hover:text-ink-2 sm:block" />
      </Link>
    </li>
  );
}

function NewPill({ n }: { n: number }) {
  return (
    <span className="inline-flex h-5 items-center rounded-full bg-brand-600 px-2 text-[11px] font-bold text-white">
      {n} new
    </span>
  );
}

function ApplicationRow({ app: a, project }: { app: Application; project: Project }) {
  const illustrators = useDemo((s) => s.illustrators);
  const ill = illustrators.find((i) => i.id === a.illustratorId);
  if (!ill || !project) return null;
  return (
    <li>
      <Link
        href={`/projects/${a.projectId}#applications`}
        className="group flex items-center gap-3.5 px-card-sm py-3.5 transition-colors hover:bg-canvas/70 sm:gap-4 sm:px-6"
      >
        <Avatar spec={ill.avatar} name={ill.displayName} size={44} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink transition-colors group-hover:text-brand-700">
            {ill.displayName}
          </p>
          <p className="mt-0.5 truncate text-meta text-muted">
            Applied to <span className="font-medium text-ink-2">{project.title}</span> · {agoLong(a.createdAt)}
          </p>
        </div>
        {a.samples.length > 0 && (
          <div className="hidden shrink-0 items-center gap-1.5 md:flex" aria-label="Sample images">
            {a.samples.slice(0, 2).map((src) => (
              <span key={src} className="relative block size-10 overflow-hidden rounded-lg bg-canvas ring-1 ring-line">
                <Art src={src} />
              </span>
            ))}
          </div>
        )}
        <div className="flex shrink-0 flex-col items-end gap-1 sm:w-[84px]">
          <p className="text-sm font-bold text-ink">{fullMoney(a.quote)}</p>
          <p className="hidden text-xs text-muted sm:block">Quote</p>
          <StatusBadge status={a.status} className="sm:hidden" />
        </div>
        <div className="hidden w-[104px] shrink-0 justify-end sm:flex">
          <StatusBadge status={a.status} />
        </div>
      </Link>
    </li>
  );
}
