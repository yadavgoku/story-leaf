"use client";

import { usePathname } from "next/navigation";
import { ART } from "@/lib/art";
import { useDemo } from "@/lib/store";

/** Which artwork sits on the right of each page. `position` keeps the subject inside the tall crop. */
const PAGE_ART: [match: RegExp, src: string, position: string][] = [
  [/^\/projects$/, ART.booksCastle.src, "86% 50%"],
  [/^\/projects\/(?!new)/, ART.forestFriends.src, "72% 50%"],
  [/^\/illustrators$/, ART.floatingCastle.src, "74% 50%"],
  [/^\/dashboard/, ART.hero.src, "88% 50%"],
  [/^\/messages/, ART.foxReading.src, "66% 50%"],
  [/^\/notifications/, ART.astronaut.src, "50% 50%"],
  [/^\/favourites/, ART.autumnFox.src, "58% 50%"],
  [/^\/profile/, ART.bookStack.src, "50% 50%"],
  [/^\/admin/, ART.panorama.src, "82% 50%"],
];

export const pageArtFor = (path: string) => PAGE_ART.find(([re]) => re.test(path));

/**
 * The page background: a warm gold-to-white wash on every page, plus a tall artwork that stays
 * on the right while the page scrolls. The fade masks let both melt into the content.
 */
export function PageBackground() {
  const path = usePathname();
  // A project page never repeats its own cover in the background.
  const cover = useDemo((s) => s.projects.find((p) => path === `/projects/${p.id}`)?.cover);
  const match = pageArtFor(path);
  const art = match && match[1] === cover ? ([match[0], ART.woodlandCottage.src, "22% 50%"] as const) : match;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="page-wash absolute inset-0" />
      {art && (
        <div key={art[1]} className="page-art absolute bottom-0 right-0 top-16 animate-fade-in">
          <img src={art[1]} alt="" className="size-full object-cover" style={{ objectPosition: art[2] }} />
        </div>
      )}
    </div>
  );
}
