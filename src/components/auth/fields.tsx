"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { Check, CircleAlert, Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui";
import { cn } from "@/lib/utils";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Red border + ring for a control with an error */
export const invalidClass = "border-red-400 focus:border-red-500 focus:ring-red-100";

/** Text input with an eye button to show or hide the password. */
export function PasswordInput({
  invalid,
  className,
  ...p
}: Omit<ComponentProps<"input">, "type"> & { invalid?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        type={show ? "text" : "password"}
        aria-invalid={invalid || undefined}
        className={cn("pr-12", invalid && invalidClass, className)}
        {...p}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
        className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink"
      >
        {show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
      </button>
    </div>
  );
}

/** Styled checkbox with a label. */
export function Checkbox({
  checked,
  onChange,
  invalid,
  children,
  className,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  invalid?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("flex cursor-pointer select-none items-start gap-3 text-sm text-ink-2", className)}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-invalid={invalid || undefined}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={cn(
          "mt-px flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-brand-100",
          checked
            ? "border-brand-600 bg-brand-600 text-white"
            : invalid
              ? "border-red-400 bg-white"
              : "border-line-strong bg-white hover:border-ink-2/50"
        )}
      >
        {checked && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      <span className="leading-snug">{children}</span>
    </label>
  );
}

/** Inline form-level alert */
export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex animate-fade-in items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm leading-snug text-red-700"
    >
      <CircleAlert className="mt-px size-[18px] shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Live requirement line, e.g. "At least 8 characters" turning green when met. */
export function Requirement({ met, children }: { met: boolean; children: ReactNode }) {
  return (
    <p className={cn("flex items-center gap-1.5 text-meta transition-colors", met ? "text-brand-700" : "text-muted")}>
      <span
        className={cn(
          "flex size-4 items-center justify-center rounded-full transition-colors",
          met ? "bg-brand-600 text-white" : "border border-line-strong"
        )}
      >
        {met && <Check className="size-2.5" strokeWidth={3.5} />}
      </span>
      {children}
    </p>
  );
}
