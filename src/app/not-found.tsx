"use client";

import { Art } from "@/components/Art";
import { ButtonLink } from "@/components/ui";
import { ART } from "@/lib/art";

export default function NotFound() {
  return (
    <div className="page grid items-center gap-10 py-16 md:grid-cols-2 md:py-24">
      <div>
        <p className="text-sm font-semibold text-brand-700">Page not found</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-ink">This page wandered off into the woods.</h1>
        <p className="mt-3 text-muted">Let&apos;s get you back to the stories.</p>
        <div className="mt-6 flex gap-3">
          <ButtonLink href="/">Back home</ButtonLink>
          <ButtonLink href="/projects" variant="secondary">
            Browse projects
          </ButtonLink>
        </div>
      </div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl">
        <Art src={ART.autumnFox.src} eager />
      </div>
    </div>
  );
}
