"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** Pill used in filter rows ("All", "Age Group ▾" in the design reference). */
export function FilterPill({
  active,
  onClick,
  children,
  className,
}: {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-meta font-semibold transition-colors",
        active
          ? "border-brand-600 bg-brand-600 text-white"
          : "border-line-strong bg-white text-ink-2 hover:border-ink-2/40 hover:text-ink",
        className
      )}
    >
      {children}
    </button>
  );
}

/**
 * Dropdown filter chip. `value` is the list of selected option values.
 * Single-select unless `multiple`.
 */
export function FilterMenu({
  label,
  options,
  value,
  onChange,
  multiple,
  align = "left",
}: {
  label: string;
  options: { value: string; label: string }[];
  value: string[];
  onChange: (v: string[]) => void;
  multiple?: boolean;
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const active = value.length > 0;
  const first = options.find((o) => o.value === value[0])?.label;
  const text = !active ? label : value.length === 1 ? first : `${label} · ${value.length}`;

  const pick = (v: string) => {
    if (multiple) onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
    else {
      onChange(value[0] === v ? [] : [v]);
      setOpen(false);
    }
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-meta font-semibold transition-colors",
          active
            ? "border-brand-600 bg-brand-50 text-brand-700"
            : "border-line-strong bg-white text-ink-2 hover:border-ink-2/40 hover:text-ink"
        )}
      >
        {text}
        <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div
          role="listbox"
          aria-multiselectable={multiple}
          className={cn(
            "absolute z-40 mt-2 w-64 animate-pop rounded-xl border border-line bg-white p-1.5 shadow-pop",
            align === "right" ? "right-0" : "left-0"
          )}
        >
          <div className="max-h-72 overflow-y-auto">
            {options.map((o) => {
              const on = value.includes(o.value);
              return (
                <button
                  key={o.value}
                  type="button"
                  role="option"
                  aria-selected={on}
                  onClick={() => pick(o.value)}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                    on ? "bg-brand-50 font-semibold text-brand-700" : "text-ink-2 hover:bg-canvas"
                  )}
                >
                  {o.label}
                  {on && <Check className="size-4 shrink-0" strokeWidth={2.5} />}
                </button>
              );
            })}
          </div>
          {active && (
            <div className="mt-1 border-t border-line px-1 pt-1.5">
              <button
                type="button"
                onClick={() => {
                  onChange([]);
                  setOpen(false);
                }}
                className="w-full rounded-lg px-2 py-1.5 text-left text-meta font-semibold text-muted hover:bg-canvas hover:text-ink"
              >
                Clear
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
