"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Check, Compass, FileText, Heart, ImagePlus, Mail, MessageCircle, Send, UserRoundPlus } from "lucide-react";
import { Art, Avatar } from "@/components/Art";
import { ProjectCard } from "@/components/cards";
import { Badge, Button, ButtonLink, EmptyState, StatusBadge } from "@/components/ui";
import { unreadIn, useDemo, useFavourites } from "@/lib/store";
import type { Application, Author, Illustrator, Invitation, Project } from "@/lib/types";
import { agoLong, budgetLabel, cn, fullMoney, shortDate } from "@/lib/utils";
import {
  ArtDot,
  CardEmpty,
  CheckItem,
  DashboardHeader,
  firstName,
  greeting,
  MessagesCard,
  MoreLink,
  plural,
  ProfileStatusBanner,
  SectionCard,
  StatTile,
} from "./parts";

/** What a complete illustrator profile needs (shown as a checklist). */
export function profileChecks(i: Illustrator) {
  return [
    { label: "Bio", done: i.bio.trim().length >= 40 },
    { label: "Tagline", done: i.tagline.trim().length > 0 },
    { label: "Style tags", done: i.styles.length > 0 },
    { label: "Rates", done: i.rateMin > 0 && i.rateMax >= i.rateMin },
    { label: "Availability", done: i.availability === "available" || !!i.availableFrom },
    {
      label: i.portfolio.length >= 6 ? "6+ portfolio images" : `Portfolio ${i.portfolio.length}/6 images`,
      done: i.portfolio.length >= 6,
    },
  ];
}

const threadHref = (projectId: string, illustratorId: string) => `/messages?thread=t-${projectId}-${illustratorId}`;

export function IllustratorDashboard({ illustrator: me }: { illustrator: Illustrator }) {
  const projects = useDemo((s) => s.projects);
  const applications = useDemo((s) => s.applications);
  const invitations = useDemo((s) => s.invitations);
  const authors = useDemo((s) => s.authors);
  const threads = useDemo((s) => s.threads);
  const respond = useDemo((s) => s.respondToInvitation);
  const favs = useFavourites();

  const project = (id: string) => projects.find((p) => p.id === id);
  const author = (id: string) => authors.find((a) => a.id === id);

  const invs = useMemo(
    () =>
      invitations
        .filter((i) => i.illustratorId === me.id)
        .sort((a, b) =>
          a.status === "pending" && b.status !== "pending"
            ? -1
            : b.status === "pending" && a.status !== "pending"
              ? 1
              : b.createdAt.localeCompare(a.createdAt)
        ),
    [invitations, me.id]
  );
  const apps = useMemo(
    () => applications.filter((a) => a.illustratorId === me.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [applications, me.id]
  );
  const unread = useMemo(() => {
    const open = threads.filter((t) => t.illustratorId === me.id && unreadIn(t, me.id) > 0);
    return {
      messages: open.reduce((n, t) => n + unreadIn(t, me.id), 0),
      threads: open.length,
      from: [...new Set(open.map((t) => t.authorId))],
    };
  }, [threads, me.id]);

  /** Live projects that fit the illustrator's styles, genres and age groups, minus ones they're already part of. */
  const recommended = useMemo(() => {
    const taken = new Set([...apps.map((a) => a.projectId), ...invs.map((i) => i.projectId)]);
    const score = (p: Project) =>
      (me.styles.includes(p.style) ? 2 : 0) + (me.genres.includes(p.genre) ? 1 : 0) + (me.ageGroups.includes(p.ageGroup) ? 0.5 : 0);
    return projects
      .filter((p) => p.status === "approved" && !taken.has(p.id))
      .map((p) => ({ p, s: score(p) }))
      .sort((a, b) => b.s - a.s || b.p.createdAt.localeCompare(a.p.createdAt))
      .slice(0, 3)
      .map((x) => x.p);
  }, [projects, apps, invs, me.styles, me.genres, me.ageGroups]);

  const pendingInvs = invs.filter((i) => i.status === "pending").length;
  const shortlisted = apps.filter((a) => a.status === "shortlisted" || a.status === "accepted").length;
  const saved = favs.projects
    .map((id) => projects.find((p) => p.id === id && p.status === "approved"))
    .filter((p): p is Project => !!p);
  const savedProjects = saved.length;

  const cover = (p?: Project) => (p ? [{ key: p.id, node: <ArtDot src={p.cover} position={p.coverPosition} /> }] : []);
  const people = (ids: string[]) =>
    [...new Set(ids)].flatMap((id) => {
      const a = author(id);
      return a ? [{ key: id, node: <Avatar spec={a.avatar} name={a.name} size={28} /> }] : [];
    });

  const news = [
    pendingInvs > 0 && plural(pendingInvs, "new invitation"),
    unread.messages > 0 && plural(unread.messages, "unread message"),
  ].filter(Boolean);
  const subtitle = news.length
    ? `You have ${news.join(" and ")}.`
    : "You're all caught up. Here are projects that could suit your style.";

  return (
    <div className="page pb-28 pt-8 sm:pt-10">
      <DashboardHeader
        title={`${greeting()}, ${firstName(me.name)}`}
        subtitle={subtitle}
        art={{ src: me.cover, position: me.coverPosition ?? "85% 50%" }}
        actions={
          <>
            <ButtonLink href="/projects">
              <Compass className="size-4" /> Browse Projects
            </ButtonLink>
            <ButtonLink href={`/illustrators/${me.id}`} variant="secondary">
              View Public Profile
            </ButtonLink>
          </>
        }
      />
      <ProfileStatusBanner status={me.status} role="illustrator" />

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
        <StatTile
          icon={<UserRoundPlus />}
          label="New invitations"
          value={pendingInvs}
          note={invs.length ? `${plural(invs.length, "invitation")} in total` : "Authors can invite you"}
          stack={people(invs.filter((i) => i.status === "pending").map((i) => i.authorId))}
        />
        <StatTile
          icon={<FileText />}
          label="Applications sent"
          value={apps.length}
          note={apps.length ? `${shortlisted} shortlisted or accepted` : "Apply to a live project"}
          stack={apps.flatMap((a) => cover(project(a.projectId)))}
        />
        <StatTile
          icon={<MessageCircle />}
          label="Unread messages"
          value={unread.messages}
          note={unread.threads ? `In ${plural(unread.threads, "conversation")}` : "You're all caught up"}
          stack={people(unread.from)}
        />
        <StatTile
          icon={<Heart />}
          label="Saved projects"
          value={savedProjects}
          note={savedProjects ? "On your shortlist" : "Tap the heart to save one"}
          stack={saved.flatMap((p) => cover(p))}
        />
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          {/* Invitations */}
          <SectionCard
            id="invitations"
            title="Invitations"
            subtitle={
              invs.length
                ? pendingInvs
                  ? `${plural(pendingInvs, "invitation")} waiting for your reply`
                  : "You've answered every invitation"
                : "Authors who like your portfolio can invite you"
            }
          >
            {invs.length === 0 ? (
              <CardEmpty
                icon={<Mail />}
                title="No invitations yet"
                text="A complete profile with at least six portfolio images helps authors find you in search."
                action={
                  <ButtonLink href="/profile" size="sm" variant="secondary">
                    Improve Profile
                  </ButtonLink>
                }
              />
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {invs.map((inv) => {
                  const p = project(inv.projectId);
                  const a = author(inv.authorId);
                  if (!p || !a) return null;
                  return (
                    <InvitationRow
                      key={inv.id}
                      inv={inv}
                      project={p}
                      author={a}
                      onRespond={(status) => respond(inv.id, status)}
                    />
                  );
                })}
              </ul>
            )}
          </SectionCard>

          {/* Applications */}
          <SectionCard
            id="applications"
            title="Your applications"
            subtitle={apps.length ? `${plural(apps.length, "application")} sent` : "Projects you apply to appear here"}
            action={apps.length ? <MoreLink href="/projects">Find more projects</MoreLink> : undefined}
          >
            {apps.length === 0 ? (
              <CardEmpty
                icon={<Send />}
                title="You haven't applied yet"
                text="Browse live projects, then apply with a quote and a few samples from your portfolio."
                action={
                  <ButtonLink href="/projects" size="sm">
                    Browse Projects
                  </ButtonLink>
                }
              />
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {apps.map((a) => {
                  const p = project(a.projectId);
                  if (!p) return null;
                  return <ApplicationRow key={a.id} app={a} project={p} author={author(p.authorId)} />;
                })}
              </ul>
            )}
          </SectionCard>
        </div>

        <aside className="flex min-w-0 flex-col gap-6">
          <ProfileCard me={me} />
          <MessagesCard userId={me.id} />
        </aside>
      </div>

      {/* Recommended */}
      <section className="mt-12">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-ink">Recommended for you</h2>
            <p className="mt-0.5 text-sm text-muted">
              {me.styles.length
                ? `Live projects that fit your ${me.styles.slice(0, 2).join(" and ").toLowerCase()} work, genres and age groups.`
                : "Add style tags to your profile and we'll match projects to your work."}
            </p>
          </div>
          <MoreLink href="/projects">Browse all projects</MoreLink>
        </div>
        {recommended.length ? (
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {recommended.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        ) : (
          <EmptyState
            className="mt-5"
            icon={<Compass />}
            title="No new matches right now"
            text="You've applied to or been invited to every live project. New projects appear here as soon as they're approved."
            action={
              <ButtonLink href="/projects" variant="secondary">
                Browse Projects
              </ButtonLink>
            }
          />
        )}
      </section>

    </div>
  );
}

/* ---------- profile completeness ---------- */

function ProfileCard({ me }: { me: Illustrator }) {
  const checks = profileChecks(me);
  const done = checks.filter((c) => c.done).length;
  const pct = Math.round((done / checks.length) * 100);
  const shots = me.portfolio.slice(0, 3);

  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      <Link
        href={`/illustrators/${me.id}`}
        aria-label="Your public profile"
        className="group grid aspect-[16/8] grid-cols-3 grid-rows-2 gap-0.5 bg-white"
      >
        {shots.length === 0 ? (
          <div className="relative col-span-3 row-span-2 overflow-hidden bg-canvas">
            <Art src={me.cover} position={me.coverPosition} />
          </div>
        ) : (
          <>
            {shots.map((s, k) => (
              <div key={s.id} className={cn("relative overflow-hidden bg-canvas", k === 0 && "col-span-2 row-span-2")}>
                <Art src={s.src} alt={s.title} className="transition duration-500 ease-out group-hover:scale-[1.04]" />
              </div>
            ))}
            {shots.length < 3 &&
              Array.from({ length: 3 - shots.length }).map((_, k) => (
                <div key={`add-${k}`} className="flex items-center justify-center bg-canvas text-faint">
                  <ImagePlus className="size-5" />
                </div>
              ))}
          </>
        )}
      </Link>
      <div className="px-card-sm pb-5 sm:px-6">
        <div className="-mt-8 flex items-end justify-between gap-3">
          <Avatar spec={me.avatar} name={me.displayName} size={64} ring />
          <StatusBadge status={me.status} className="mb-1" />
        </div>
        <h2 className="mt-2 text-lg font-bold leading-snug text-ink">{me.displayName}</h2>
        <p className="mt-0.5 truncate text-meta text-muted">
          {me.tagline || "Add a tagline"}
          {me.location ? ` · ${me.location}` : ""}
        </p>

        <div className="mt-5 flex items-baseline justify-between">
          <p className="text-sm font-semibold text-ink">{pct === 100 ? "Profile complete" : "Profile strength"}</p>
          <p className="text-sm font-bold text-brand-700">{pct}%</p>
        </div>
        <div
          className="mt-2 h-2 overflow-hidden rounded-full bg-brand-100"
          role="progressbar"
          aria-label="Profile completeness"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <div className="h-full rounded-full bg-brand-600 transition-[width] duration-500" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-meta text-muted">
          {pct === 100
            ? "Authors see your full portfolio, rates and availability."
            : `${plural(checks.length - done, "step")} left. Complete profiles appear higher in search.`}
        </p>
        <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2.5">
          {checks.map((c) => (
            <li key={c.label} className="min-w-0">
              <CheckItem done={c.done} href="/profile">
                {c.label}
              </CheckItem>
            </li>
          ))}
        </ul>
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <ButtonLink href="/profile" size="sm" variant="secondary">
            Edit Profile
          </ButtonLink>
          <ButtonLink href="/profile#portfolio" size="sm" variant="soft">
            <ImagePlus className="size-4" /> Add Artwork
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

/* ---------- invitation & application rows ---------- */

function InvitationRow({
  inv,
  project: p,
  author: a,
  onRespond,
}: {
  inv: Invitation;
  project: Project;
  author: Author;
  onRespond: (status: "accepted" | "declined") => void;
}) {
  const pending = inv.status === "pending";
  return (
    <li className="flex flex-col gap-4 px-card-sm py-card-sm sm:flex-row sm:gap-5 sm:px-6">
      <Link
        href={`/projects/${p.id}`}
        className="group relative aspect-[16/9] w-full shrink-0 overflow-hidden rounded-xl bg-canvas sm:aspect-[4/3] sm:w-[148px]"
        aria-label={p.title}
      >
        <Art src={p.cover} position={p.coverPosition} className="transition duration-500 ease-out group-hover:scale-[1.04]" />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div className="min-w-0">
            <h3 className="text-body font-bold leading-snug text-ink">
              <Link href={`/projects/${p.id}`} className="hover:text-brand-700">
                {p.title}
              </Link>
            </h3>
            <p className="mt-0.5 text-meta text-muted">
              {p.ageGroup} · {p.style} · {budgetLabel(p.budgetMin, p.budgetMax)} · Due {shortDate(p.deadline)}
            </p>
          </div>
          {pending ? (
            <Badge tone="amber" dot>
              Awaiting your reply
            </Badge>
          ) : (
            <StatusBadge status={inv.status} />
          )}
        </div>

        {/* The author's note, styled like an incoming chat bubble */}
        <div className="mt-3.5 flex items-start gap-2.5">
          <Avatar spec={a.avatar} name={a.name} size={30} />
          <div className="min-w-0 rounded-2xl rounded-tl-md bg-sand px-3.5 py-2.5">
            <p className="text-xs font-semibold text-ink">
              {a.name} <span className="font-normal text-muted">invited you · {agoLong(inv.createdAt)}</span>
            </p>
            <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-ink-2">{inv.message}</p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
          {pending && (
            <div className="flex gap-2.5">
              <Button size="sm" onClick={() => onRespond("accepted")}>
                <Check className="size-4" strokeWidth={2.5} /> Accept
              </Button>
              <Button size="sm" variant="secondary" onClick={() => onRespond("declined")}>
                Decline
              </Button>
            </div>
          )}
          <MoreLink href={threadHref(inv.projectId, inv.illustratorId)} className={cn(pending && "sm:ml-auto")}>
            Open conversation
          </MoreLink>
        </div>
      </div>
    </li>
  );
}

function ApplicationRow({ app: a, project: p, author }: { app: Application; project: Project; author?: Author }) {
  return (
    <li className="flex items-center gap-4 px-card-sm py-4 sm:px-6">
      <Link
        href={`/projects/${p.id}`}
        className="group relative aspect-[4/3] w-[76px] shrink-0 overflow-hidden rounded-xl bg-canvas sm:w-[88px]"
        aria-label={p.title}
      >
        <Art src={p.cover} position={p.coverPosition} className="transition duration-500 ease-out group-hover:scale-[1.05]" />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h3 className="min-w-0 truncate text-body font-bold text-ink">
            <Link href={`/projects/${p.id}`} className="hover:text-brand-700">
              {p.title}
            </Link>
          </h3>
          {a.status === "new" ? (
            <Badge tone="blue" dot>
              Sent
            </Badge>
          ) : (
            <StatusBadge status={a.status} />
          )}
        </div>
        <p className="mt-0.5 truncate text-meta text-muted">
          {author ? `${author.name} · ` : ""}Applied {shortDate(a.createdAt)}
          <span className="sm:hidden"> · {fullMoney(a.quote)}</span>
        </p>
        <MoreLink href={threadHref(a.projectId, a.illustratorId)} className="mt-1.5 sm:hidden">
          Open conversation
        </MoreLink>
      </div>
      <div className="hidden w-[84px] shrink-0 text-right sm:block">
        <p className="text-sm font-bold text-ink">{fullMoney(a.quote)}</p>
        <p className="mt-0.5 text-xs text-muted">Your quote</p>
      </div>
      <ButtonLink
        href={threadHref(a.projectId, a.illustratorId)}
        size="sm"
        variant="secondary"
        className="hidden shrink-0 sm:inline-flex"
      >
        <MessageCircle className="size-4" /> Conversation
      </ButtonLink>
    </li>
  );
}
