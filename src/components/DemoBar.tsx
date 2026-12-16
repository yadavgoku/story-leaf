"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, ChevronDown, CircleCheck, ListChecks, RotateCcw, X } from "lucide-react";
import { ROLE_LABEL } from "@/lib/data";
import { useDemo } from "@/lib/store";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Every requirement from the client's MVP brief, mapped to the screen that shows it. */
const BRIEF: { group: string; items: { text: string; href: string; as: Role }[] }[] = [
  {
    group: "Authors",
    items: [
      { text: "Sign up and create a profile", href: "/signup?role=author", as: "visitor" },
      { text: "Post a book project: concept, age group, style, budget range, deadline", href: "/projects/new", as: "author" },
      { text: "Search illustrators by style, availability and price range", href: "/illustrators", as: "author" },
      { text: "Invite illustrators to a project", href: "/illustrators/i3", as: "author" },
      { text: "Review applications on a project", href: "/projects/p1", as: "author" },
    ],
  },
  {
    group: "Illustrators",
    items: [
      { text: "Sign up with style tags, rates and availability", href: "/signup?role=illustrator", as: "visitor" },
      { text: "Upload a portfolio of images", href: "/profile", as: "illustrator" },
      { text: "Browse projects and apply", href: "/projects", as: "illustrator" },
      { text: "Accept or decline invitations", href: "/dashboard", as: "illustrator" },
    ],
  },
  {
    group: "Both",
    items: [
      { text: "Message inside a project, with image attachments", href: "/messages", as: "author" },
      { text: "Email notifications: applications, invitations, messages", href: "/notifications", as: "author" },
      { text: "Save favourites", href: "/favourites", as: "illustrator" },
    ],
  },
  {
    group: "Admin",
    items: [
      { text: "Approve, hide or remove profiles and projects", href: "/admin/moderation", as: "admin" },
      { text: "Manage styles, genres and age groups", href: "/admin/taxonomy", as: "admin" },
      { text: "See sign-ups, projects and applications", href: "/admin", as: "admin" },
    ],
  },
];

const LATER = ["Publisher accounts", "Payments & escrow", "Milestones", "Mobile apps"];
const ROLES: Role[] = ["visitor", "author", "illustrator", "admin"];

export function DemoBar() {
  const role = useDemo((s) => s.role);
  const setRole = useDemo((s) => s.setRole);
  const resetDemo = useDemo((s) => s.resetDemo);
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const [sheet, setSheet] = useState(false);

  useEffect(() => {
    if (window.innerWidth < 768) setOpen(false);
  }, []);

  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSheet(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sheet]);

  const goTo = (href: string, as: Role) => {
    setRole(as);
    setSheet(false);
    router.push(href);
  };

  return (
    <>
      <div className="fixed bottom-4 left-4 z-[60] max-w-[calc(100vw-2rem)]">
        {open ? (
          <div className="flex animate-pop items-center gap-1 rounded-full bg-ink p-1 pl-3 text-white shadow-pop">
            <span className="mr-1 hidden items-center gap-2 text-xs font-semibold text-white/70 sm:flex">
              <span className="size-2 rounded-full bg-brand-400" />
              Demo · view as
            </span>
            <div className="no-scrollbar flex overflow-x-auto rounded-full bg-white/10 p-0.5">
              {ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  aria-pressed={role === r}
                  className={cn(
                    "whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                    role === r ? "bg-white text-ink" : "text-white/75 hover:text-white"
                  )}
                >
                  {ROLE_LABEL[r]}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setSheet(true)}
              className="ml-1 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-400"
            >
              <ListChecks className="size-3.5" />
              <span className="hidden sm:inline">MVP checklist</span>
              <span className="sm:hidden">Brief</span>
            </button>
            <button
              type="button"
              aria-label="Minimise demo bar"
              onClick={() => setOpen(false)}
              className="flex size-7 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
            >
              <ChevronDown className="size-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex animate-pop items-center gap-2 rounded-full bg-ink px-3.5 py-2 text-xs font-semibold text-white shadow-pop"
          >
            <span className="size-2 rounded-full bg-brand-400" />
            Demo · {ROLE_LABEL[role]}
          </button>
        )}
      </div>

      {sheet && (
        <div className="fixed inset-0 z-[75]" role="dialog" aria-modal="true" aria-label="MVP checklist">
          <div className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-[2px]" onClick={() => setSheet(false)} />
          <aside className="absolute inset-y-0 right-0 flex w-full max-w-[440px] animate-fade-in flex-col bg-white shadow-pop">
            <div className="flex items-start justify-between gap-4 border-b border-line px-card py-card-sm">
              <div>
                <h2 className="text-lg font-bold text-ink">Your MVP brief, screen by screen</h2>
                <p className="mt-1 text-sm text-muted">
                  Every item from the job post, linked to where it lives in this demo. Sample data only.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSheet(false)}
                className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-canvas hover:text-ink"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-card py-card-sm">
              {BRIEF.map((g) => (
                <section key={g.group} className="mb-6">
                  <h3 className="mb-2 text-sm font-bold text-ink">{g.group}</h3>
                  <ul className="space-y-1">
                    {g.items.map((it) => (
                      <li key={it.text}>
                        <button
                          type="button"
                          onClick={() => goTo(it.href, it.as)}
                          className="group flex w-full items-start gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-canvas"
                        >
                          <CircleCheck className="mt-0.5 size-[18px] shrink-0 text-brand-600" />
                          <span className="flex-1 text-sm leading-snug text-ink-2">{it.text}</span>
                          <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand-700 opacity-70 group-hover:opacity-100">
                            {ROLE_LABEL[it.as]}
                            <ArrowRight className="size-3.5" />
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
              <section className="rounded-xl bg-canvas p-4">
                <h3 className="text-sm font-bold text-ink">Not in this job, planned for later</h3>
                <p className="mt-1.5 text-sm text-muted">{LATER.join(" · ")}</p>
              </section>
            </div>
            <div className="border-t border-line px-card py-4">
              <button
                type="button"
                onClick={() => {
                  resetDemo();
                  setSheet(false);
                  router.push("/");
                }}
                className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"
              >
                <RotateCcw className="size-4" />
                Reset demo data
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
