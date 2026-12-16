"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  CalendarDays,
  CircleDollarSign,
  Clock,
  EyeOff,
  Heart,
  ImageIcon,
  MapPin,
  MessageCircle,
  PenLine,
  ShieldCheck,
  Trash2,
  UserPlus,
  UserRound,
  UserX,
} from "lucide-react";
import { Art, Avatar } from "@/components/Art";
import { AvailabilityBadge, IllustratorCard } from "@/components/cards";
import { InviteModal, firstNameOf } from "@/components/illustrators/InviteModal";
import { PortfolioGallery, artPosition } from "@/components/illustrators/PortfolioGallery";
import { Lightbox } from "@/components/Lightbox";
import { Button, ButtonLink, Card, EmptyState, Tabs, Tag } from "@/components/ui";
import { useDemo, useFavourites, useMe } from "@/lib/store";
import type { Illustrator, ModStatus } from "@/lib/types";
import { availabilityOf, budgetLabel, cn, longDate, monthYear, rateLabel, usePageTitle } from "@/lib/utils";

type TabId = "portfolio" | "about" | "availability";

export default function IllustratorProfilePage() {
  const { id } = useParams<{ id: string }>();
  const illustrators = useDemo((s) => s.illustrators);
  const i = useMemo(() => illustrators.find((x) => x.id === id), [illustrators, id]);
  const me = useMe();
  usePageTitle(i ? i.displayName : "Illustrator");

  if (!i) {
    return (
      <div className="page pb-24 pt-10 sm:pt-16">
        <EmptyState
          icon={<UserX />}
          title="We couldn't find this illustrator"
          text="The link may be out of date. Browse everyone who's open to new book projects."
          action={<ButtonLink href="/illustrators">Browse Illustrators</ButtonLink>}
        />
      </div>
    );
  }

  const isOwner = me.userId === i.id;
  if (i.status !== "approved" && !isOwner && !me.isAdmin) {
    return (
      <div className="page pb-24 pt-10 sm:pt-16">
        <EmptyState
          icon={<EyeOff />}
          title="This profile isn't available right now"
          text="It may still be waiting for review, or it has been hidden by the team."
          action={<ButtonLink href="/illustrators">Browse Illustrators</ButtonLink>}
        />
      </div>
    );
  }

  return <Profile key={i.id} i={i} isOwner={isOwner} />;
}

/* ------------------------------------------------------------------ */

function Profile({ i, isOwner }: { i: Illustrator; isOwner: boolean }) {
  const { role, author, isVisitor, isAdmin } = useMe();
  const illustrators = useDemo((s) => s.illustrators);
  const threads = useDemo((s) => s.threads);
  const toggleFavourite = useDemo((s) => s.toggleFavourite);
  const favs = useFavourites();

  const [tab, setTab] = useState<TabId>("portfolio");
  const [inviteFor, setInviteFor] = useState<Illustrator | null>(null);
  const [shown, setShown] = useState<number | null>(null);

  const first = firstNameOf(i);
  const avail = availabilityOf(i);
  const tags = [...i.styles, ...i.genres];
  const saved = favs.illustrators.includes(i.id);

  /** The author's most recent conversation with this illustrator */
  const thread = useMemo(() => {
    if (!author) return undefined;
    const last = (t: (typeof threads)[number]) => t.messages[t.messages.length - 1]?.at ?? "";
    return threads
      .filter((t) => t.authorId === author.id && t.illustratorId === i.id)
      .sort((a, b) => last(b).localeCompare(last(a)))[0];
  }, [threads, author, i.id]);

  const similar = useMemo(() => {
    const shared = (o: Illustrator) =>
      o.styles.filter((s) => i.styles.includes(s)).length * 2 +
      o.genres.filter((g) => i.genres.includes(g)).length +
      (o.availability === "available" ? 0.5 : 0);
    return illustrators
      .filter((o) => o.id !== i.id && o.status === "approved" && o.styles.some((s) => i.styles.includes(s)))
      .sort((a, b) => shared(b) - shared(a))
      .slice(0, 3);
  }, [illustrators, i]);

  const images = useMemo(() => i.portfolio.map((p) => ({ src: p.src, title: p.title })), [i.portfolio]);
  const canInvite = role === "author" && !!author;
  const invite = () => setInviteFor(i);

  /* ---------- actions (right of the name, as in the design reference) ---------- */
  const actions: ReactNode = isOwner ? (
    <ButtonLink href="/profile">
      <PenLine className="size-4" />
      Edit Profile
    </ButtonLink>
  ) : (
    <>
      {!isAdmin && (
        <button
          type="button"
          aria-pressed={saved}
          onClick={() => toggleFavourite("illustrators", i.id)}
          className={cn(
            "inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-brand-600 px-card-sm text-sm font-semibold transition-colors",
            saved ? "bg-brand-50 text-brand-800" : "bg-white text-ink hover:bg-brand-50"
          )}
        >
          <Heart className={cn("size-4", saved ? "fill-rose-500 text-rose-500" : "text-brand-700")} />
          {saved ? "Saved" : "Save"}
        </button>
      )}
      {canInvite && thread && (
        <ButtonLink href={`/messages?thread=${thread.id}`} variant="secondary">
          <MessageCircle className="size-4" />
          Message
        </ButtonLink>
      )}
      {canInvite && i.status === "approved" && (
        <Button onClick={invite}>
          <UserPlus className="size-4" />
          Invite to Project
        </Button>
      )}
      {isVisitor && (
        <ButtonLink href="/signup?role=author">
          <UserPlus className="size-4" />
          Invite to Project
        </ButtonLink>
      )}
    </>
  );

  return (
    <div className="pb-24">
      {(isAdmin || (isOwner && i.status !== "approved")) && (
        <div className="page py-4 sm:py-5">
          <StatusBanner i={i} isOwner={isOwner} />
        </div>
      )}

      {/* Cover banner, full bleed like the design reference */}
      <div className="relative h-40 overflow-hidden bg-canvas sm:h-[210px] lg:h-[240px]">
        <Art src={i.cover} position={i.coverPosition ?? artPosition(i.cover)} alt="" eager />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-linear-to-t from-black/10 to-transparent" />
      </div>

      <div className="page">
        {/* Identity */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-8">
          <div className="relative -mt-14 w-fit shrink-0 sm:-mt-16 lg:-mt-[76px]">
            <Avatar spec={i.avatar} name={i.displayName} size={112} ring className="rounded-full shadow-lift lg:hidden" />
            <Avatar
              spec={i.avatar}
              name={i.displayName}
              size={152}
              ring
              className="hidden rounded-full shadow-lift lg:inline-flex"
            />
            {i.status === "approved" && (
              <span
                title="Verified by the team"
                className="absolute bottom-0.5 right-0.5 flex size-8 items-center justify-center rounded-full bg-white shadow-card lg:bottom-2 lg:right-2 lg:size-9"
              >
                <BadgeCheck className="size-7 fill-brand-600 text-white lg:size-8" strokeWidth={2} />
                <span className="sr-only">Verified profile</span>
              </span>
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-5 sm:flex-row sm:items-start sm:justify-between lg:pt-6">
            <div className="min-w-0">
              <h1 className="text-title font-bold leading-tight tracking-tight text-ink">
                {i.displayName}
              </h1>
              <p className="mt-1 text-body text-ink-2">{i.tagline}</p>
              {tags.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {tags.slice(0, 4).map((t) => (
                    <Tag key={t} className="px-3 text-meta">
                      {t}
                    </Tag>
                  ))}
                  {tags.length > 4 && (
                    <button
                      type="button"
                      onClick={() => setTab("about")}
                      title={tags.slice(4).join(", ")}
                      className="rounded-full bg-sand px-3 py-1 text-meta font-medium text-ink-2 transition-colors hover:bg-line"
                    >
                      +{tags.length - 4}
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-3 [&>*]:flex-1 sm:[&>*]:flex-none">{actions}</div>
          </div>
        </div>

        {/* Meta row */}
        <ul className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-line pb-5 text-sm text-ink-2 lg:mt-7">
          <li className="inline-flex items-center gap-2">
            <CircleDollarSign className="size-[18px] text-muted" />
            {rateLabel(i.rateMin, i.rateMax)}
          </li>
          <li className="inline-flex items-center gap-2">
            <CalendarDays className="size-[18px] text-muted" />
            <span className={cn(i.availability === "available" && "font-semibold text-brand-700")}>{avail.label}</span>
          </li>
          {i.location && (
            <li className="inline-flex items-center gap-2">
              <MapPin className="size-[18px] text-muted" />
              Based in {i.location}
            </li>
          )}
        </ul>

        <Tabs<TabId>
          className="mt-4 border-b-0"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "portfolio", label: "Portfolio", count: i.portfolio.length },
            { id: "about", label: "About" },
            { id: "availability", label: "Availability" },
          ]}
        />

        <div className="mt-6 animate-fade-in" key={tab}>
          {tab === "portfolio" &&
            (i.portfolio.length ? (
              <PortfolioGallery items={i.portfolio} onOpen={setShown} />
            ) : (
              <EmptyState
                icon={<ImageIcon />}
                title={isOwner ? "Your portfolio is empty" : "No artwork yet"}
                text={
                  isOwner
                    ? "Upload a few finished pieces. Authors decide in seconds, so lead with your strongest work."
                    : `${first} hasn't uploaded any artwork yet.`
                }
                action={isOwner ? <ButtonLink href="/profile?tab=portfolio">Upload Artwork</ButtonLink> : undefined}
              />
            ))}
          {tab === "about" && <AboutTab i={i} onOpen={setShown} onSeeAll={() => setTab("portfolio")} />}
          {tab === "availability" && (
            <AvailabilityTab
              i={i}
              cta={
                isOwner ? (
                  <ButtonLink href="/profile?tab=rates" variant="secondary" className="w-full">
                    <PenLine className="size-4" />
                    Update Availability
                  </ButtonLink>
                ) : canInvite && i.status === "approved" ? (
                  <Button onClick={invite} className="w-full">
                    <UserPlus className="size-4" />
                    Invite to Project
                  </Button>
                ) : isVisitor ? (
                  <ButtonLink href="/signup?role=author" className="w-full">
                    <UserPlus className="size-4" />
                    Invite to Project
                  </ButtonLink>
                ) : null
              }
            />
          )}
        </div>

        {similar.length > 0 && (
          <section className="mt-16 border-t border-line pt-10 sm:mt-20">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-ink">Similar illustrators</h2>
                <p className="mt-1 text-sm text-muted">Artists who share {first}&apos;s style.</p>
              </div>
              <Link
                href="/illustrators"
                className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
              >
                View all <ArrowRight className="size-4" />
              </Link>
            </div>
            <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {similar.map((o) => (
                <IllustratorCard key={o.id} illustrator={o} onInvite={canInvite ? setInviteFor : undefined} />
              ))}
            </div>
          </section>
        )}
      </div>

      <Lightbox images={images} index={shown} onIndex={setShown} />
      {inviteFor && <InviteModal illustrator={inviteFor} open onClose={() => setInviteFor(null)} />}
    </div>
  );
}

/* ---------------- status banner (owner + admin) ---------------- */

const BANNER: Record<ModStatus, { icon: ReactNode; box: string; title: [string, string]; text: [string, string] }> = {
  pending: {
    icon: <Clock className="size-5" />,
    box: "border-amber-200 bg-amber-50 text-amber-900 [&_.ico]:bg-amber-100 [&_.ico]:text-amber-700",
    title: ["Your profile is waiting for review", "Waiting for review"],
    text: [
      "An admin checks new profiles before authors can find them. You can keep editing in the meantime.",
      "Approve this profile to show it in search and let authors invite this illustrator.",
    ],
  },
  hidden: {
    icon: <EyeOff className="size-5" />,
    box: "border-line-strong bg-canvas text-ink [&_.ico]:bg-white [&_.ico]:text-ink-2",
    title: ["Your profile is hidden", "Hidden from search"],
    text: [
      "Authors can't find or open your profile right now. Check your email from the team for details.",
      "Only this illustrator and admins can see the profile.",
    ],
  },
  removed: {
    icon: <Trash2 className="size-5" />,
    box: "border-red-200 bg-red-50 text-red-900 [&_.ico]:bg-red-100 [&_.ico]:text-red-700",
    title: ["Your profile was removed", "Removed"],
    text: [
      "It didn't meet the community guidelines, so it isn't shown anywhere on the platform.",
      "This profile isn't shown anywhere on the platform.",
    ],
  },
  approved: {
    icon: <ShieldCheck className="size-5" />,
    box: "border-brand-200 bg-brand-50 text-brand-900 [&_.ico]:bg-brand-100 [&_.ico]:text-brand-700",
    title: ["Your profile is live", "Admin view: this profile is live"],
    text: ["Authors can find you in search.", "It appears in search and authors can invite this illustrator."],
  },
};

function StatusBanner({ i, isOwner }: { i: Illustrator; isOwner: boolean }) {
  const moderate = useDemo((s) => s.moderate);
  const b = BANNER[i.status];
  const k = isOwner ? 0 : 1;
  const act = (status: ModStatus) => moderate("illustrator", i.id, status);
  return (
    <div className={cn("flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center", b.box)}>
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span className="ico flex size-9 shrink-0 items-center justify-center rounded-full">{b.icon}</span>
        <div className="min-w-0 pt-0.5">
          <p className="text-sm font-semibold">{b.title[k]}</p>
          <p className="mt-0.5 text-meta opacity-80">{b.text[k]}</p>
        </div>
      </div>
      {isOwner ? (
        <ButtonLink href="/profile" size="sm" variant="secondary" className="shrink-0">
          <PenLine className="size-3.5" />
          Edit Profile
        </ButtonLink>
      ) : (
        <div className="flex shrink-0 flex-wrap gap-2">
          {i.status !== "approved" && (
            <Button size="sm" onClick={() => act("approved")}>
              Approve
            </Button>
          )}
          {i.status !== "hidden" && (
            <Button size="sm" variant="secondary" onClick={() => act("hidden")}>
              Hide
            </Button>
          )}
          {i.status !== "removed" && (
            <Button size="sm" variant="danger" onClick={() => act("removed")}>
              Remove
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------- about ---------------- */

function AboutTab({ i, onOpen, onSeeAll }: { i: Illustrator; onOpen: (k: number) => void; onSeeAll: () => void }) {
  const first = firstNameOf(i);
  const recent = i.portfolio.slice(0, 3);
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12">
      <div className="min-w-0">
        <h2 className="text-lg font-bold text-ink">About {first}</h2>
        {i.bio ? (
          <p className="mt-3 max-w-[68ch] text-body leading-7 text-ink-2">{i.bio}</p>
        ) : (
          <p className="mt-3 text-body text-muted">{first} hasn&apos;t written a bio yet.</p>
        )}

        <dl className="mt-8 grid gap-5 sm:grid-cols-3">
          <Fact icon={<UserRound className="size-[18px]" />} label="Illustrator" value={i.name} />
          <Fact icon={<MapPin className="size-[18px]" />} label="Based in" value={i.location || "Not set yet"} />
          <Fact icon={<CalendarCheck className="size-[18px]" />} label="Member since" value={monthYear(i.joinedAt)} />
        </dl>

        {recent.length > 0 && (
          <div className="mt-10">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-base font-bold text-ink">Recent work</h3>
              {i.portfolio.length > 3 && (
                <button
                  type="button"
                  onClick={onSeeAll}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
                >
                  See all {i.portfolio.length} <ArrowRight className="size-4" />
                </button>
              )}
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 sm:gap-4">
              {recent.map((p, k) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onOpen(k)}
                  aria-label={`Open “${p.title}” full size`}
                  className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-canvas"
                >
                  <Art
                    src={p.src}
                    alt={p.title}
                    position={artPosition(p.src)}
                    className="transition duration-500 group-hover:scale-[1.04]"
                  />
                  <span className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-black/5" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <Card className="h-fit divide-y divide-line p-0">
        <TagGroup title="Styles" items={i.styles} tone="brand" />
        <TagGroup title="Genres" items={i.genres} />
        <TagGroup title="Age groups" items={i.ageGroups} />
        <div className="flex items-center justify-between gap-3 px-card py-card-sm">
          <span className="text-sm font-semibold text-ink">Rate</span>
          <span className="text-sm font-semibold text-ink-2">{rateLabel(i.rateMin, i.rateMax)}</span>
        </div>
      </Card>
    </div>
  );
}

function Fact({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-canvas text-ink-2">{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs text-muted">{label}</dt>
        <dd className="truncate text-sm font-semibold text-ink">{value}</dd>
      </div>
    </div>
  );
}

function TagGroup({ title, items, tone }: { title: string; items: string[]; tone?: "brand" }) {
  return (
    <div className="px-card py-card-sm">
      <p className="text-sm font-semibold text-ink">{title}</p>
      {items.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {items.map((t) => (
            <Tag key={t} tone={tone ?? "gray"} className="px-3 text-meta">
              {t}
            </Tag>
          ))}
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted">None added yet</p>
      )}
    </div>
  );
}

/* ---------------- availability ---------------- */

type MonthState = "open" | "partial" | "booked";

const HATCH = "repeating-linear-gradient(135deg, var(--color-sand) 0 6px, white 6px 12px)";

function nextMonths(i: Illustrator) {
  const now = new Date();
  const free =
    i.availability === "available" || !i.availableFrom
      ? null
      : (() => {
          const d = new Date(i.availableFrom);
          d.setHours(0, 0, 0, 0);
          return d;
        })();
  return Array.from({ length: 6 }, (_, k) => {
    const start = new Date(now.getFullYear(), now.getMonth() + k, 1);
    const end = new Date(now.getFullYear(), now.getMonth() + k + 1, 0);
    let state: MonthState = "open";
    if (free) state = free <= start ? "open" : free <= end ? "partial" : "booked";
    return {
      key: `${start.getFullYear()}-${start.getMonth()}`,
      month: start.toLocaleDateString("en-US", { month: "short" }),
      year: start.getFullYear(),
      state,
      day: free && state === "partial" ? free.getDate() : null,
      /** Share of the month already booked (partial months) */
      booked: free && state === "partial" ? (free.getDate() - 1) / end.getDate() : 0,
    };
  });
}

/** Month tile: hatched = booked, brand tint = free. Partly booked months are split at the free date. */
function monthBackground(m: ReturnType<typeof nextMonths>[number]) {
  if (m.state === "booked") return { backgroundImage: HATCH };
  if (m.state === "partial") {
    const at = `${Math.round(m.booked * 100)}%`;
    return {
      backgroundImage: `linear-gradient(90deg, transparent ${at}, var(--color-brand-50) ${at}), ${HATCH}`,
    };
  }
  return undefined;
}

function AvailabilityTab({ i, cta }: { i: Illustrator; cta: ReactNode }) {
  const { author } = useMe();
  const projects = useDemo((s) => s.projects);
  const months = useMemo(() => nextMonths(i), [i]);
  const free = i.availability === "available" || !i.availableFrom;
  const first = firstNameOf(i);

  /** For authors: can this illustrator start before each of their deadlines? */
  const fit = useMemo(() => {
    if (!author) return [];
    const start = new Date(free ? Date.now() : i.availableFrom!);
    start.setHours(0, 0, 0, 0);
    return projects
      .filter((p) => p.authorId === author.id && (p.status === "approved" || p.status === "pending"))
      .sort((a, b) => a.deadline.localeCompare(b.deadline))
      .slice(0, 3)
      .map((p) => {
        const due = new Date(p.deadline);
        due.setHours(0, 0, 0, 0);
        return { p, ok: start.getTime() < due.getTime() };
      });
  }, [author, projects, free, i.availableFrom]);

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
      <Card className="flex flex-col p-card">
        <p className="text-sm font-semibold text-muted">Current status</p>
        <div className="mt-2.5">
          <AvailabilityBadge illustrator={i} />
        </div>
        <dl className="mt-6 divide-y divide-line border-y border-line">
          <Row label="Next opening" value={free ? "Today" : longDate(i.availableFrom!)} />
          <Row label="Rate" value={rateLabel(i.rateMin, i.rateMax)} />
          <Row label="32-page picture book" value={budgetLabel(i.rateMin * 32, i.rateMax * 32)} />
        </dl>
        <p className="mt-4 text-meta leading-relaxed text-muted">
          The book estimate is the per-page rate times 32 pages. {first} confirms a final quote after reading your brief.
        </p>
        {cta && <div className="mt-auto pt-6">{cta}</div>}
      </Card>

      <Card className="p-card">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="text-lg font-bold text-ink">Next 6 months</h3>
            <p className="mt-1 text-sm text-muted">
              {free
                ? `${first} is open to new book projects now.`
                : i.availability === "from"
                  ? `${first} finishes current work and is free from ${longDate(i.availableFrom!)}.`
                  : `${first} is fully booked until ${monthYear(i.availableFrom!)}.`}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-4 text-xs text-muted">
            <Legend className="border border-brand-200 bg-brand-50">Available</Legend>
            <Legend className="border border-line" style={{ backgroundImage: HATCH }}>
              Booked
            </Legend>
          </div>
        </div>
        <ol className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {months.map((m) => (
            <li
              key={m.key}
              className={cn(
                "flex flex-col rounded-xl border px-4 py-3.5",
                m.state === "booked" ? "border-line" : "border-brand-200 bg-brand-50"
              )}
              style={monthBackground(m)}
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-lg font-bold text-ink">{m.month}</span>
                <span className="text-xs text-muted">{m.year}</span>
              </span>
              <span
                className={cn(
                  "mt-3 inline-flex w-fit items-center gap-1.5 text-xs font-semibold",
                  m.state === "booked" ? "text-muted" : "text-brand-700",
                  m.state === "partial" && "rounded-full bg-white/90 px-2 py-0.5 -ml-2"
                )}
              >
                <span className={cn("size-1.5 rounded-full", m.state === "booked" ? "bg-faint" : "bg-brand-500")} />
                <span className="whitespace-nowrap">
                  {m.state === "open" ? (
                    "Available"
                  ) : m.state === "partial" ? (
                    <>
                      <span className="hidden sm:inline">Free from </span>
                      <span className="sm:hidden">From </span>
                      {m.month} {m.day}
                    </>
                  ) : (
                    "Booked"
                  )}
                </span>
              </span>
            </li>
          ))}
        </ol>

        {fit.length > 0 ? (
          <div className="mt-7 border-t border-line pt-6">
            <p className="text-sm font-semibold text-ink">Your deadlines</p>
            <ul className="mt-3 space-y-3 sm:space-y-2.5">
              {fit.map(({ p, ok }) => (
                <li key={p.id} className="flex items-start gap-3 sm:items-center">
                  <span className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-canvas">
                    <Art src={p.cover} position={p.coverPosition} />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                    <span className="min-w-0 max-w-full">
                      <span className="block truncate text-sm font-semibold text-ink">{p.title}</span>
                      <span className="block text-xs text-muted">Due {longDate(p.deadline)}</span>
                    </span>
                    <span
                      className={cn(
                        "shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
                        ok ? "bg-brand-50 text-brand-700 ring-brand-600/15" : "bg-sand text-muted ring-ink/10"
                      )}
                    >
                      {ok ? "Free before deadline" : "Not free in time"}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mt-6 text-meta text-muted">
            Dates come from {first}&apos;s profile and are updated as projects finish.
          </p>
        )}
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-right text-sm font-semibold text-ink">{value}</dd>
    </div>
  );
}

function Legend({ className, style, children }: { className: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("size-3 rounded-[4px]", className)} style={style} />
      {children}
    </span>
  );
}
