"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { Art, Avatar } from "@/components/Art";
import { LogoMark, Wordmark } from "@/components/Logo";
import { APP_EMAIL, APP_NAME } from "@/lib/brand";
import { Badge, Card } from "@/components/ui";
import { DEMO_USERS } from "@/lib/data";
import { displayName, findUser, prefsOf, useDemo } from "@/lib/store";
import type { AnyUser, Author, EmailPrefs, Illustrator, Project } from "@/lib/types";
import { agoLong, budgetLabel, cn, fullMoney, shortDate } from "@/lib/utils";
import { firstName, imagesLabel } from "./helpers";

type Kind = "applications" | "invitations" | "messages";

const TABS: { id: Kind; label: string }[] = [
  { id: "applications", label: "Application" },
  { id: "invitations", label: "Invitation" },
  { id: "messages", label: "Message" },
];

interface EmailModel {
  subject: string;
  lead: ReactNode;
  project?: Project;
  facts?: string[];
  excerpt?: { from?: AnyUser; text: string };
  images?: string[];
  cta: { label: string; href: string };
  at: string;
  /** Built from sample data because the account has no matching activity yet */
  sample?: boolean;
}

const B = ({ children }: { children: ReactNode }) => <strong className="font-semibold text-ink">{children}</strong>;

/** Builds the email the signed-in member would get, from the demo's real data. */
function useEmail(kind: Kind, recipient: Author | Illustrator | undefined): EmailModel | null {
  const projects = useDemo((s) => s.projects);
  const applications = useDemo((s) => s.applications);
  const invitations = useDemo((s) => s.invitations);
  const threads = useDemo((s) => s.threads);
  const authors = useDemo((s) => s.authors);
  const illustrators = useDemo((s) => s.illustrators);

  return useMemo(() => {
    if (!recipient) return null;
    const people = { authors, illustrators };
    const project = (id: string) => projects.find((p) => p.id === id);
    const desc = <T extends { createdAt: string }>(a: T, b: T) => b.createdAt.localeCompare(a.createdAt);
    const me = recipient.id;
    const facts = (p: Project) => [p.ageGroup, p.style, budgetLabel(p.budgetMin, p.budgetMax), `Due ${shortDate(p.deadline)}`];
    // Fallback example when the account has no matching activity yet
    const sampleProject = projects.find((p) => p.status === "approved" && p.authorId !== me) ?? projects[0]!;
    const sampleIllustrator = illustrators.find((i) => i.status === "approved" && i.id !== me) ?? illustrators[0]!;
    const sampleAuthor = findUser(people, sampleProject.authorId) as Author | undefined;

    if (kind === "messages") {
      const latest = threads
        .filter((t) => t.authorId === me || t.illustratorId === me)
        .flatMap((t) => t.messages.filter((m) => !m.system && m.senderId !== me).map((m) => ({ t, m })))
        .sort((a, b) => b.m.at.localeCompare(a.m.at))[0];
      const sender = latest ? findUser(people, latest.m.senderId) : recipient.role === "author" ? sampleIllustrator : sampleAuthor;
      const p = latest ? project(latest.t.projectId) : sampleProject;
      const text = latest
        ? latest.m.text.trim() || imagesLabel(latest.m.images.length)
        : "Hello! I'd love to hear more about the story. Do you already have a page layout in mind?";
      return {
        subject: `New message from ${displayName(sender)}`,
        lead: (
          <>
            <B>{displayName(sender)}</B> sent you a message about <B>{p?.title}</B>.
          </>
        ),
        project: p,
        excerpt: { from: sender, text },
        images: latest?.m.images,
        cta: { label: "Reply", href: latest ? `/messages?thread=${latest.t.id}` : "/messages" },
        at: latest?.m.at ?? new Date().toISOString(),
        sample: !latest,
      };
    }

    if (recipient.role === "author") {
      if (kind === "applications") {
        const app = applications.filter((a) => project(a.projectId)?.authorId === me).sort(desc)[0];
        const p = app ? project(app.projectId)! : sampleProject;
        const ill = (app ? findUser(people, app.illustratorId) : sampleIllustrator) as Illustrator | undefined;
        const quote = app?.quote ?? Math.round((p.budgetMin + p.budgetMax) / 2 / 100) * 100;
        return {
          subject: `New application for “${p.title}”`,
          lead: (
            <>
              <B>{displayName(ill)}</B> applied to <B>{p.title}</B> with a quote of <B>{fullMoney(quote)}</B>.
            </>
          ),
          project: p,
          excerpt: {
            from: ill,
            text: app?.message ?? "Hello! This story is exactly the kind of world I love to paint. I can share a test spread this week.",
          },
          images: app?.samples ?? ill?.portfolio.slice(0, 2).map((x) => x.src),
          cta: { label: "View application", href: `/projects/${p.id}` },
          at: app?.createdAt ?? new Date().toISOString(),
          sample: !app,
        };
      }
      // invitations: an illustrator replied to the author's invitation
      const inv =
        invitations.filter((i) => i.authorId === me && i.status !== "pending").sort(desc)[0] ??
        invitations.filter((i) => i.authorId === me).sort(desc)[0];
      const p = inv ? project(inv.projectId)! : sampleProject;
      const ill = (inv ? findUser(people, inv.illustratorId) : sampleIllustrator) as Illustrator | undefined;
      const declined = inv?.status === "declined";
      const thread = inv && threads.find((t) => t.projectId === inv.projectId && t.illustratorId === inv.illustratorId);
      const reply = thread?.messages.find((m) => !m.system && m.senderId === inv?.illustratorId && m.at >= inv.createdAt);
      return {
        subject: `${displayName(ill)} ${declined ? "declined" : "accepted"} your invitation`,
        lead: declined ? (
          <>
            <B>{displayName(ill)}</B> declined your invitation to <B>{p.title}</B>. You can invite another illustrator at any time.
          </>
        ) : (
          <>
            Good news! <B>{displayName(ill)}</B> accepted your invitation to <B>{p.title}</B>. Plan the details together in
            Messages.
          </>
        ),
        project: p,
        excerpt: reply ? { from: ill, text: reply.text.trim() || imagesLabel(reply.images.length) } : undefined,
        images: reply?.images,
        cta: { label: "View invitation", href: thread ? `/messages?thread=${thread.id}` : "/messages" },
        at: reply?.at ?? inv?.createdAt ?? new Date().toISOString(),
        sample: !inv,
      };
    }

    /* illustrator */
    if (kind === "applications") {
      const app =
        applications.filter((a) => a.illustratorId === me && a.status !== "new").sort(desc)[0] ??
        applications.filter((a) => a.illustratorId === me).sort(desc)[0];
      const p = app ? project(app.projectId)! : sampleProject;
      const au = findUser(people, p.authorId);
      const status = app && app.status !== "new" ? app.status : "shortlisted";
      const subject = {
        shortlisted: `You've been shortlisted for “${p.title}”`,
        accepted: `Your application for “${p.title}” was accepted`,
        declined: `Update on your application for “${p.title}”`,
      }[status];
      const lead = {
        shortlisted: (
          <>
            <B>{displayName(au)}</B> shortlisted your application for <B>{p.title}</B>. They may message you with a few questions
            before deciding.
          </>
        ),
        accepted: (
          <>
            <B>{displayName(au)}</B> accepted your application for <B>{p.title}</B>. Time to start sketching!
          </>
        ),
        declined: (
          <>
            <B>{displayName(au)}</B> went with another illustrator for <B>{p.title}</B>. Thank you for applying, and good luck with
            your next project.
          </>
        ),
      }[status];
      return {
        subject,
        lead,
        project: p,
        facts: [...facts(p).slice(0, 2), app ? `Your quote ${fullMoney(app.quote)}` : budgetLabel(p.budgetMin, p.budgetMax)],
        cta: { label: "View application", href: `/projects/${p.id}` },
        at: app?.createdAt ?? new Date().toISOString(),
        sample: !app,
      };
    }
    const inv =
      invitations.filter((i) => i.illustratorId === me && i.status === "pending").sort(desc)[0] ??
      invitations.filter((i) => i.illustratorId === me).sort(desc)[0];
    const p = inv ? project(inv.projectId)! : sampleProject;
    const au = (inv ? findUser(people, inv.authorId) : sampleAuthor) as Author | undefined;
    return {
      subject: `${displayName(au)} invited you to “${p.title}”`,
      lead: (
        <>
          <B>{displayName(au)}</B> would like you to illustrate <B>{p.title}</B>.
        </>
      ),
      project: p,
      facts: facts(p),
      excerpt: { from: au, text: inv?.message ?? "I love your portfolio. Would you be available for this project?" },
      cta: { label: "View invitation", href: "/dashboard" },
      at: inv?.createdAt ?? new Date().toISOString(),
      sample: !inv,
    };
  }, [kind, recipient, projects, applications, invitations, threads, authors, illustrators]);
}

function deliveryOf(prefs: EmailPrefs, kind: Kind): { label: string; tone: "green" | "blue" | "gray" } {
  if (!prefs[kind]) return { label: "Off", tone: "gray" };
  return prefs.frequency === "daily" ? { label: "Daily digest", tone: "blue" } : { label: "Sent instantly", tone: "green" };
}

export function EmailPreviewCard({ onManage }: { onManage: () => void }) {
  const role = useDemo((s) => s.role);
  const userId = useDemo((s) => s.userId);
  const authors = useDemo((s) => s.authors);
  const illustrators = useDemo((s) => s.illustrators);
  const allPrefs = useDemo((s) => s.emailPrefs);
  const [kind, setKind] = useState<Kind>("applications");

  // Admins preview what authors receive.
  const isMember = role === "author" || role === "illustrator";
  const recipient = findUser({ authors, illustrators }, isMember ? userId : DEMO_USERS.author) as Author | Illustrator | undefined;
  const email = useEmail(kind, recipient);
  const prefs = prefsOf({ emailPrefs: allPrefs }, recipient?.id ?? "");
  const delivery = deliveryOf(prefs, kind);

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-card-sm pt-5 sm:px-6">
        <div className="min-w-0">
          <h2 className="text-lg font-bold leading-tight text-ink">Email preview</h2>
          <p className="mt-0.5 text-meta text-muted">
            {!isMember
              ? "What an author receives"
              : email?.sample
                ? "An example until your account has activity"
                : "Exactly what lands in your inbox"}
          </p>
        </div>
        {isMember && <Badge tone={delivery.tone} dot>{delivery.label}</Badge>}
      </div>

      <div role="tablist" aria-label="Email type" className="mx-5 mt-4 grid grid-cols-3 gap-1 rounded-full bg-sand p-1 sm:mx-6">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={kind === t.id}
            onClick={() => setKind(t.id)}
            className={cn(
              "h-8 rounded-full text-meta font-semibold transition-colors",
              kind === t.id ? "bg-white text-ink shadow-card" : "text-muted hover:text-ink"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {email && recipient && (
        <div className="mx-5 mt-4 overflow-hidden rounded-xl border border-line sm:mx-6" key={kind}>
          {/* envelope */}
          <dl className="grid animate-fade-in grid-cols-[52px_minmax(0,1fr)] gap-x-2 gap-y-1 border-b border-line bg-white px-4 py-3 text-xs leading-snug">
            <dt className="text-faint">From</dt>
            <dd className="truncate text-ink-2">
              <span className="font-semibold text-ink">{APP_NAME}</span>{" "}
              <span className="text-muted">&lt;{APP_EMAIL}&gt;</span>
            </dd>
            <dt className="text-faint">To</dt>
            <dd className="truncate text-ink-2">
              {displayName(recipient)} <span className="text-muted">&lt;{recipient.email}&gt;</span>
            </dd>
            <dt className="text-faint">Subject</dt>
            <dd className="font-semibold text-ink">{email.subject}</dd>
          </dl>

          {/* message body */}
          <div className="bg-canvas px-3 py-4 sm:px-4">
            <div className="mx-auto max-w-[400px] animate-fade-in rounded-xl bg-white px-card-sm py-card-sm shadow-card">
              <div className="flex items-center gap-2">
                <LogoMark className="h-5" />
                <Wordmark className="text-body" />
              </div>

              <p className="mt-5 text-body font-semibold text-ink">Hi {firstName(recipient)},</p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{email.lead}</p>

              {email.project && (
                <div className="mt-4 flex items-center gap-3 rounded-xl border border-line p-2.5">
                  <span className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-canvas">
                    <Art src={email.project.cover} position={email.project.coverPosition} eager />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink">{email.project.title}</span>
                    <span className="mt-0.5 block text-xs leading-snug text-muted">
                      {(email.facts ?? [email.project.ageGroup, email.project.style, email.project.genre]).join(" · ")}
                    </span>
                  </span>
                </div>
              )}

              {email.excerpt && (
                <div className="mt-4 rounded-xl bg-sand p-3">
                  {email.excerpt.from && (
                    <div className="flex items-center gap-2">
                      <Avatar spec={email.excerpt.from.avatar} name={displayName(email.excerpt.from)} size={22} />
                      <span className="truncate text-xs font-semibold text-ink">{displayName(email.excerpt.from)}</span>
                      <span className="ml-auto shrink-0 text-[11px] text-faint">{agoLong(email.at)}</span>
                    </div>
                  )}
                  <p className="mt-2 line-clamp-4 text-meta leading-relaxed text-ink-2">{email.excerpt.text}</p>
                  {email.images && email.images.length > 0 && (
                    <div className="mt-2.5 flex gap-1.5">
                      {email.images.slice(0, 3).map((src, i) => (
                        <span key={`${src.slice(-20)}-${i}`} className="relative h-12 w-16 overflow-hidden rounded-md bg-white">
                          <Art src={src} alt="" eager />
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <Link
                href={email.cta.href}
                className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-brand-600 px-card-sm text-sm font-semibold text-white transition-colors hover:bg-brand-700"
              >
                {email.cta.label}
              </Link>

              <p className="mt-6 border-t border-line pt-4 text-[11.5px] leading-relaxed text-faint">
                You&apos;re receiving this because you have email notifications on.{" "}
                <button type="button" onClick={onManage} className="font-medium text-muted underline underline-offset-2 hover:text-ink">
                  Manage email settings
                </button>
              </p>
            </div>
          </div>
        </div>
      )}

      <p className="px-card-sm pb-5 pt-3 text-meta text-muted sm:px-6">
        In the live product these are sent through a transactional email service.
      </p>
    </Card>
  );
}
