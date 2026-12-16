"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Heart } from "lucide-react";
import { IllustratorCard, ProjectCard } from "@/components/cards";
import { ButtonLink, EmptyState, PageHeader, RoleGate, Tabs } from "@/components/ui";
import { useDemo, useFavourites, useMe } from "@/lib/store";
import type { Illustrator, Project } from "@/lib/types";
import { cn, usePageTitle } from "@/lib/utils";

type Tab = "illustrators" | "projects";

export default function FavouritesPage() {
  usePageTitle("Favourites");
  const { role } = useMe();
  return (
    <RoleGate allow={["author", "illustrator"]} title="Favourites are for authors and illustrators">
      {/* keyed by role so the default tab follows the demo role switcher */}
      <Favourites key={role} defaultTab={role === "author" ? "illustrators" : "projects"} />
    </RoleGate>
  );
}

const overlap = (a: string[], b: Set<string>) => a.reduce((n, x) => n + (b.has(x) ? 1 : 0), 0);

function Favourites({ defaultTab }: { defaultTab: Tab }) {
  const { userId, author, illustrator } = useMe();
  const favs = useFavourites();
  const projects = useDemo((s) => s.projects);
  const illustrators = useDemo((s) => s.illustrators);
  const [tab, setTab] = useState<Tab>(defaultTab);

  // Most recently saved first (saving puts an id at the front of the list).
  const savedIllustrators = useMemo(
    () =>
      favs.illustrators
        .map((id) => illustrators.find((i) => i.id === id))
        .filter((i): i is Illustrator => !!i && i.status !== "removed"),
    [favs.illustrators, illustrators]
  );
  const savedProjects = useMemo(
    () =>
      favs.projects
        .map((id) => projects.find((p) => p.id === id))
        .filter((p): p is Project => !!p && p.status !== "removed"),
    [favs.projects, projects]
  );

  // A few more to explore, ranked by the styles and genres of what's already saved.
  const moreIllustrators = useMemo(() => {
    const taste = new Set([...savedIllustrators.flatMap((i) => [...i.styles, ...i.genres]), ...(author?.genres ?? [])]);
    return illustrators
      .filter((i) => i.status === "approved" && i.id !== userId && !favs.illustrators.includes(i.id))
      .map((i) => ({ i, score: overlap([...i.styles, ...i.genres], taste) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((x) => x.i);
  }, [illustrators, savedIllustrators, favs.illustrators, userId, author]);
  const moreProjects = useMemo(() => {
    const taste = new Set([
      ...savedProjects.flatMap((p) => [p.style, p.genre]),
      ...(illustrator ? [...illustrator.styles, ...illustrator.genres] : []),
    ]);
    return projects
      .filter((p) => p.status === "approved" && p.authorId !== userId && !favs.projects.includes(p.id))
      .map((p) => ({ p, score: overlap([p.style, p.genre], taste) }))
      .sort((a, b) => b.score - a.score || b.p.saves - a.p.saves)
      .slice(0, 3)
      .map((x) => x.p);
  }, [projects, savedProjects, favs.projects, userId, illustrator]);

  const tabs = [
    { id: "illustrators" as const, label: "Illustrators", count: savedIllustrators.length },
    { id: "projects" as const, label: "Projects", count: savedProjects.length },
  ];
  // Put the tab that matters most for this role first.
  if (defaultTab === "projects") tabs.reverse();

  const isIllustrators = tab === "illustrators";
  const saved = isIllustrators ? savedIllustrators.length : savedProjects.length;
  const browse = isIllustrators ? "/illustrators" : "/projects";

  return (
    <div className="page pb-24 pt-page">
      <PageHeader
        title="Favourites"
        subtitle="Projects and illustrators you've saved."
        className="max-sm:gap-0"
        actions={
          // Desktop only, and not next to an empty state that already has the same button.
          // (Phones get the empty-state button and the "See all" link, so the tabs never jump.)
          saved > 0 ? (
            <ButtonLink href={browse} variant="secondary" className="hidden sm:inline-flex">
              {isIllustrators ? "Browse Illustrators" : "Browse Projects"}
            </ButtonLink>
          ) : undefined
        }
      />

      <Tabs className="mt-8" tabs={tabs} value={tab} onChange={setTab} />

      {saved === 0 ? (
        <EmptyState
          className="mt-8 py-14"
          icon={<Heart />}
          title={isIllustrators ? "No saved illustrators yet" : "No saved projects yet"}
          text={
            isIllustrators
              ? author
                ? "Tap the heart on any illustrator to keep a shortlist here, ready to invite to your projects."
                : "Tap the heart on any illustrator whose work inspires you, and find them here later."
              : illustrator
                ? "Tap the heart on any project to keep it here while you prepare your application."
                : "Tap the heart on any project to find it here later."
          }
          action={
            <ButtonLink href={browse}>
              {isIllustrators ? (author ? "Find Illustrators" : "Browse Illustrators") : "Browse Projects"}
            </ButtonLink>
          }
        />
      ) : (
        <>
          <p className="mt-6 text-sm text-muted">
            {saved} saved {isIllustrators ? (saved === 1 ? "illustrator" : "illustrators") : saved === 1 ? "project" : "projects"} ·
            most recent first. Tap a heart to remove one.
          </p>
          <div className={cn("mt-4 grid gap-grid sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4", isIllustrators ? "grid-cols-1" : "grid-cols-2")}>
            {isIllustrators
              ? savedIllustrators.map((i) => <IllustratorCard key={i.id} illustrator={i} className="animate-fade-up" />)
              : savedProjects.map((p) => <ProjectCard key={p.id} project={p} showStatus className="animate-fade-up" />)}
          </div>
        </>
      )}

      {(isIllustrators ? moreIllustrators.length : moreProjects.length) > 0 && (
        <section className="mt-14 border-t border-line pt-10" aria-labelledby="more-title">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 id="more-title" className="text-lg font-bold text-ink">
                {isIllustrators ? "More illustrators to explore" : "More projects to explore"}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {saved > 0 ? "Picked for the styles and genres you've saved." : "A few to get you started."}
              </p>
            </div>
            <Link
              href={browse}
              className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
            >
              See all <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className={cn("mt-6 grid gap-grid sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4", isIllustrators ? "grid-cols-1" : "grid-cols-2")}>
            {isIllustrators
              ? moreIllustrators.map((i) => <IllustratorCard key={i.id} illustrator={i} />)
              : moreProjects.map((p) => <ProjectCard key={p.id} project={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}
