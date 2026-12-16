"use client";

import Link from "next/link";
import { ArrowRight, Heart, Palette, PenLine, type LucideIcon } from "lucide-react";
import { Art, Avatar } from "@/components/Art";
import { ButtonLink } from "@/components/ui";
import { ART } from "@/lib/art";
import { displayName, useMe } from "@/lib/store";

/**
 * Landing hero from the design reference: the watercolour of the boy and the fox fills a
 * full-width band, anchored right, so its white left side holds the headline.
 * Below lg the artwork sits on top and the text follows.
 */
export function Hero() {
  return (
    <section className="relative">
      {/* Mobile & tablet: the art first, cropped on the castle, the boy and the fox */}
      <div className="relative aspect-[16/10] overflow-hidden [mask-image:linear-gradient(to_bottom,#000_80%,transparent)] sm:aspect-[16/9] lg:hidden">
        <Art src={ART.hero.src} alt={ART.hero.alt} eager className="object-[87%_50%] sm:object-[75%_50%]" />
      </div>

      <div className="relative overflow-hidden lg:h-[clamp(560px,40vw,780px)]">
        {/* Desktop: art at its natural ratio, pinned right. Its left 40% is pure white, so it melts into the page. */}
        <div
          aria-hidden
          className="absolute inset-y-0 right-0 hidden aspect-[1493/640] h-full translate-x-[2%] mix-blend-multiply [mask-image:linear-gradient(to_bottom,#000_72%,transparent_98%)] lg:block"
        >
          <Art src={ART.hero.src} eager />
        </div>

        <div className="page relative flex h-full items-center lg:pb-[84px]">
          <div className="w-full max-w-[600px] animate-fade-up pt-7 sm:pt-9 lg:pt-0">
            <Welcome />
            <h1 className="text-display font-bold leading-[1.05] tracking-tight text-ink">
              Bring Stories
              <br />
              to Life Together
            </h1>
            <p className="mt-4 max-w-[400px] text-lead leading-relaxed text-ink-2 sm:mt-5 sm:text-lg lg:text-xl">
              Find talented illustrators or discover exciting book projects.
            </p>
            <div className="mt-6 flex flex-col gap-2.5 min-[420px]:flex-row sm:mt-8 sm:gap-3">
              <ButtonLink href="/projects" size="lg" className="h-11 px-7 sm:h-12">
                Explore Projects
                <ArrowRight className="size-[18px]" />
              </ButtonLink>
              <ButtonLink href="/illustrators" size="lg" variant="secondary" className="h-11 border-ink-2/40 px-7 sm:h-12">
                Browse Illustrators
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** A small "welcome back" link above the headline for signed-in demo users. */
function Welcome() {
  const { user, role, isVisitor } = useMe();
  if (isVisitor || !user) return null;
  const first = role === "illustrator" ? displayName(user) : user.name.split(" ")[0];
  const href = role === "admin" ? "/admin" : "/dashboard";
  return (
    <Link
      href={href}
      className="group mb-6 inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-white/90 py-1 pl-1 pr-3.5 text-meta font-medium text-ink-2 shadow-card backdrop-blur transition-colors hover:border-line-strong hover:text-ink"
    >
      <Avatar spec={user.avatar} name={displayName(user)} size={26} />
      <span className="truncate">
        Welcome back, <span className="font-semibold text-ink">{first}</span>
      </span>
      <span className="text-faint" aria-hidden>
        ·
      </span>
      <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-brand-700">
        {role === "admin" ? "Open admin" : "Your dashboard"}
        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

const FEATURES: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: PenLine, title: "For Authors", text: "Post your book project and find the right illustrator." },
  { icon: Palette, title: "For Illustrators", text: "Showcase your art and apply to projects." },
  { icon: Heart, title: "Save & Connect", text: "Keep your favourites and message easily." },
];

/** The white card with three features that overlaps the bottom of the hero art. */
export function FeatureBar() {
  return (
    <div className="page relative z-10 mt-8 sm:mt-10 lg:-mt-[84px]">
      <ul className="grid divide-y divide-line rounded-2xl border border-line bg-white shadow-lift sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <li
            key={title}
            className="flex items-start gap-4 px-card-sm py-card-sm sm:flex-col sm:items-center sm:gap-0 sm:px-6 sm:py-8 sm:text-center"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600 sm:size-auto sm:bg-transparent">
              <Icon className="size-[22px] sm:size-7" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <h3 className="text-body font-bold text-ink sm:mt-3.5 sm:text-base">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted sm:mx-auto sm:max-w-[240px]">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
