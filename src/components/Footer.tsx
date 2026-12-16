import Link from "next/link";
import { LogoMark, Wordmark } from "@/components/Logo";
import { APP_NAME } from "@/lib/brand";

const COLS: [string, [string, string][]][] = [
  [
    "Platform",
    [
      ["Book projects", "/projects"],
      ["Illustrators", "/illustrators"],
      ["Post a project", "/projects/new"],
    ],
  ],
  [
    "Join",
    [
      ["Sign up as an author", "/signup?role=author"],
      ["Sign up as an illustrator", "/signup?role=illustrator"],
      ["Sign in", "/signin"],
    ],
  ],
];

export function Footer() {
  return (
    <footer className="relative mt-auto bg-linear-to-br from-brand-800 to-brand-900 text-white">
      <div className="page grid grid-cols-2 gap-x-6 gap-y-8 py-9 sm:grid-cols-[1.4fr_1fr_1fr] sm:gap-10 sm:py-12">
        <div className="col-span-2 max-w-sm sm:col-span-1">
          <div className="flex items-center gap-2.5">
            <LogoMark className="text-honey-300" />
            <Wordmark tone="dark" />
          </div>
          <p className="mt-3 text-sm leading-relaxed text-white/70">
            Where children&apos;s book authors find illustrators, and illustrators find their next story.
          </p>
        </div>
        {COLS.map(([title, links]) => (
          <div key={title}>
            <p className="text-sm font-semibold text-honey-200">{title}</p>
            <ul className="mt-3 space-y-2.5">
              {links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="text-sm text-white/75 hover:text-white">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <p className="page pb-20 pt-5 text-xs text-white/60 md:pb-5 md:text-right">
          © 2026 {APP_NAME} · Clickable MVP demo with sample data. Nothing you do here is sent anywhere.
        </p>
      </div>
    </footer>
  );
}
