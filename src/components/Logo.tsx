import Link from "next/link";
import { APP_NAME, APP_NAME_PARTS } from "@/lib/brand";
import { cn } from "@/lib/utils";

/** Open-book mark from the design reference */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 30" fill="none" aria-hidden="true" className={cn("h-7 w-auto text-brand-600", className)}>
      <path
        d="M2 5.1c0-.8.7-1.4 1.5-1.3 4.9.5 9.6 2 13.5 4.6v19.1c-4-2.5-8.7-4-13.5-4.5-.8-.1-1.5-.8-1.5-1.6V5.1Z"
        fill="currentColor"
      />
      <path
        d="M34 5.1c0-.8-.7-1.4-1.5-1.3-4.9.5-9.6 2-13.5 4.6v19.1c4-2.5 8.7-4 13.5-4.5.8-.1 1.5-.8 1.5-1.6V5.1Z"
        fill="currentColor"
      />
      <path
        d="M6 10.3c2.6.4 5.1 1.2 7.4 2.5M6 14.6c2.6.4 5.1 1.2 7.4 2.5M30 10.3c-2.6.4-5.1 1.2-7.4 2.5M30 14.6c-2.6.4-5.1 1.2-7.4 2.5"
        stroke="#fff"
        strokeOpacity=".55"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** "Story" + coloured "leaf". `tone="dark"` is for the green footer. */
export function Wordmark({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  const [a, b] = APP_NAME_PARTS;
  return (
    <span className={cn("text-[1.1875rem] font-bold leading-none tracking-tight", tone === "dark" ? "text-white" : "text-ink", className)}>
      {a}
      <span className={tone === "dark" ? "text-honey-300" : "text-brand-600"}>{b}</span>
    </span>
  );
}

export function Logo({ className, nameClassName }: { className?: string; nameClassName?: string }) {
  return (
    <Link href="/" aria-label={`${APP_NAME}, home`} className={cn("inline-flex shrink-0 items-center gap-2", className)}>
      <LogoMark />
      <Wordmark className={nameClassName} />
    </Link>
  );
}
