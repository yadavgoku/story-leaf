"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { EllipsisVertical } from "lucide-react";
import { IconButton } from "@/components/ui";
import { cn } from "@/lib/utils";

export type MenuItem =
  | { label: string; icon: ReactNode; href: string; hint?: string }
  | { label: string; icon: ReactNode; onSelect: () => void; hint?: string }
  | "divider";

/** Round kebab button with a small dropdown menu (closes on outside click / Escape). */
export function MenuButton({
  items,
  label = "More options",
  className,
  buttonClassName,
}: {
  items: MenuItem[];
  label?: string;
  className?: string;
  buttonClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const row =
    "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-ink-2 transition-colors hover:bg-canvas hover:text-ink";

  return (
    <div ref={ref} className={cn("relative", className)}>
      <IconButton
        label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "border border-line bg-white shadow-[0_1px_2px_rgb(16_24_40/0.05)]",
          open && "border-line-strong bg-canvas text-ink",
          buttonClassName
        )}
      >
        <EllipsisVertical className="size-[18px]" />
      </IconButton>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-12 z-30 w-[min(17rem,calc(100vw-2.5rem))] animate-pop rounded-xl border border-line bg-white p-1.5 shadow-pop"
        >
          {items.map((it, k) => {
            if (it === "divider") return <div key={`d-${k}`} className="mx-2 my-1.5 h-px bg-line" />;
            const body = (
              <>
                <span className="text-muted [&_svg]:size-4">{it.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{it.label}</span>
                  {it.hint && <span className="block truncate text-xs font-normal text-muted">{it.hint}</span>}
                </span>
              </>
            );
            return "href" in it ? (
              <Link key={it.label} role="menuitem" href={it.href} className={row} onClick={() => setOpen(false)}>
                {body}
              </Link>
            ) : (
              <button
                key={it.label}
                role="menuitem"
                type="button"
                className={row}
                onClick={() => {
                  setOpen(false);
                  it.onSelect();
                }}
              >
                {body}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
