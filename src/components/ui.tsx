"use client";

import Link from "next/link";
import { useEffect, useId, type ButtonHTMLAttributes, type ComponentProps, type ReactNode } from "react";
import { ArrowLeft, Check, ChevronDown, X } from "lucide-react";
import { ROLE_LABEL } from "@/lib/data";
import { useDemo, useMe } from "@/lib/store";
import type { Role } from "@/lib/types";
import { cn, type Tone } from "@/lib/utils";

/* ================= Buttons ================= */

export type ButtonVariant = "primary" | "secondary" | "ghost" | "soft" | "danger" | "dark";
export type ButtonSize = "sm" | "md" | "lg";

export function buttonClass({
  variant = "primary",
  size = "md",
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(
    "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-[background-color,border-color,color,box-shadow] duration-150 disabled:pointer-events-none disabled:opacity-50",
    {
      primary: "bg-linear-to-b from-[#1a8347] to-brand-600 text-white shadow-[0_1px_2px_rgb(16_24_40/0.12),0_6px_16px_-8px_rgb(22_119_63/0.6)] hover:from-brand-600 hover:to-brand-700",
      secondary: "border border-line-strong bg-white text-ink shadow-[0_1px_2px_rgb(16_24_40/0.05)] hover:bg-canvas",
      ghost: "text-ink-2 hover:bg-canvas hover:text-ink",
      soft: "bg-brand-50 text-brand-700 hover:bg-brand-100",
      danger: "border border-red-200 bg-white text-red-600 hover:bg-red-50",
      dark: "bg-ink text-white hover:bg-ink-2",
    }[variant],
    { sm: "h-8 px-3.5 text-meta", md: "h-10 px-card-sm text-sm", lg: "h-12 px-card text-body" }[size],
    className
  );
}

export function Button({
  variant,
  size,
  className,
  type = "button",
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button type={type} className={buttonClass({ variant, size, className })} {...p} />;
}

export function ButtonLink({
  variant,
  size,
  className,
  ...p
}: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <Link className={buttonClass({ variant, size, className })} {...p} />;
}

export function IconButton({
  label,
  className,
  children,
  dot,
  count,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; dot?: boolean; count?: number }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "relative inline-flex size-10 shrink-0 items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-canvas hover:text-ink",
        className
      )}
      {...p}
    >
      {children}
      {count ? (
        <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
          {count > 9 ? "9+" : count}
        </span>
      ) : dot ? (
        <span className="absolute right-2 top-2 size-2 rounded-full bg-brand-500 ring-2 ring-white" />
      ) : null}
    </button>
  );
}

/* ================= Tags & badges ================= */

export function Tag({
  children,
  tone = "gray",
  className,
}: {
  children: ReactNode;
  tone?: "gray" | "brand" | "outline";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium",
        {
          gray: "bg-sand text-ink-2",
          brand: "bg-brand-50 text-brand-700",
          outline: "border border-line bg-white text-ink-2",
        }[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

const TONE: Record<Tone, string> = {
  green: "bg-brand-50 text-brand-700 ring-brand-600/15",
  amber: "bg-amber-50 text-amber-700 ring-amber-600/20",
  gray: "bg-sand text-ink-2 ring-ink/10",
  red: "bg-red-50 text-red-700 ring-red-600/15",
  blue: "bg-sky-50 text-sky-700 ring-sky-600/15",
  violet: "bg-violet-50 text-violet-700 ring-violet-600/15",
};
const DOT: Record<Tone, string> = {
  green: "bg-brand-500",
  amber: "bg-amber-500",
  gray: "bg-faint",
  red: "bg-red-500",
  blue: "bg-sky-500",
  violet: "bg-violet-500",
};

export function Badge({
  tone = "gray",
  dot,
  children,
  className,
}: {
  tone?: Tone;
  dot?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        TONE[tone],
        className
      )}
    >
      {dot && <span className={cn("size-1.5 rounded-full", DOT[tone])} />}
      {children}
    </span>
  );
}

export const STATUS_META: Record<string, { label: string; tone: Tone }> = {
  pending: { label: "Pending review", tone: "amber" },
  approved: { label: "Live", tone: "green" },
  hidden: { label: "Hidden", tone: "gray" },
  removed: { label: "Removed", tone: "red" },
  new: { label: "New", tone: "blue" },
  shortlisted: { label: "Shortlisted", tone: "violet" },
  accepted: { label: "Accepted", tone: "green" },
  declined: { label: "Declined", tone: "gray" },
};

/** Status pill for moderation / application / invitation statuses */
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const m = STATUS_META[status] ?? { label: status, tone: "gray" as Tone };
  return (
    <Badge tone={m.tone} dot className={className}>
      {m.label}
    </Badge>
  );
}

/* ================= Surfaces ================= */

export function Card({ className, ...p }: ComponentProps<"div">) {
  return <div className={cn("rounded-2xl border border-line bg-white shadow-card", className)} {...p} />;
}

export function PageHeader({
  title,
  subtitle,
  actions,
  back,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {back && (
          <Link
            href={back.href}
            className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-ink-2 hover:text-ink"
          >
            <ArrowLeft className="size-4" />
            {back.label}
          </Link>
        )}
        <h1 className="text-title font-bold leading-tight tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mt-1.5 text-body text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  text?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-2xl border border-dashed border-line-strong bg-white px-card py-12 text-center",
        className
      )}
    >
      {icon && (
        <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-700 [&_svg]:size-6">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {text && <p className="mt-1.5 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ================= Form controls ================= */

const control =
  "w-full rounded-lg border border-line-strong bg-white text-[16px] text-ink sm:text-body placeholder:text-faint shadow-[0_1px_2px_rgb(16_24_40/0.05)] transition-[border-color,box-shadow] focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100 disabled:bg-canvas disabled:text-muted";

export function Field({
  label,
  required,
  hint,
  error,
  aside,
  htmlFor,
  className,
  children,
}: {
  label: ReactNode;
  required?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  aside?: ReactNode;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-sm font-semibold text-ink-2">
          {label}
          {required && <span className="text-ink-2"> *</span>}
        </label>
        {aside && <span className="text-xs text-faint">{aside}</span>}
      </div>
      {children}
      {error ? (
        <p className="text-meta text-red-600">{error}</p>
      ) : hint ? (
        <p className="text-meta text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ className, ...p }: ComponentProps<"input">) {
  return <input className={cn(control, "h-11 px-3.5", className)} {...p} />;
}

export function Textarea({ className, ...p }: ComponentProps<"textarea">) {
  return <textarea className={cn(control, "min-h-28 resize-y px-3.5 py-2.5 leading-relaxed", className)} {...p} />;
}

export function Select({ className, children, ...p }: ComponentProps<"select">) {
  const empty = p.value === "" || p.value === undefined;
  return (
    <div className="relative">
      <select
        className={cn(control, "h-11 appearance-none pl-3.5 pr-10", empty && "text-faint", className)}
        {...p}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
    </div>
  );
}

/** On/off switch */
export function Switch({
  checked,
  onChange,
  label,
  className,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
        checked ? "bg-brand-600" : "bg-line-strong",
        className
      )}
    >
      <span
        className={cn(
          "inline-block size-5 rounded-full bg-white shadow-sm transition-transform",
          checked ? "translate-x-[22px]" : "translate-x-0.5"
        )}
      />
    </button>
  );
}

/** Selectable pill used for multi-select tags (styles, genres, filters). */
export function ChoiceChip({
  selected,
  onClick,
  children,
  className,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-sm font-medium transition-colors",
        selected
          ? "border-brand-600 bg-brand-50 text-brand-700"
          : "border-line-strong bg-white text-ink-2 hover:border-ink-2/40 hover:text-ink",
        className
      )}
    >
      {selected && <Check className="size-3.5" strokeWidth={3} />}
      {children}
    </button>
  );
}

/* ================= Tabs ================= */

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: { id: T; label: string; count?: number }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div role="tablist" className={cn("no-scrollbar flex gap-7 overflow-x-auto border-b border-line", className)}>
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          type="button"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cn(
            "relative -mb-px inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 pb-3 pt-1 text-sm font-semibold transition-colors",
            value === t.id ? "border-brand-600 text-brand-700" : "border-transparent text-muted hover:text-ink"
          )}
        >
          {t.label}
          {t.count != null && (
            <span
              className={cn(
                "rounded-full px-1.5 py-px text-[11px] font-bold",
                value === t.id ? "bg-brand-50 text-brand-700" : "bg-sand text-muted"
              )}
            >
              {t.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/* ================= Modal ================= */

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={id}
    >
      <div className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-[2px]" onClick={onClose} />
      <div
        className={cn(
          "relative flex max-h-[92dvh] w-full animate-pop flex-col rounded-t-3xl bg-white shadow-pop sm:rounded-2xl",
          { sm: "sm:max-w-md", md: "sm:max-w-lg", lg: "sm:max-w-2xl", xl: "sm:max-w-4xl" }[size]
        )}
      >
        <div className="flex items-start justify-between gap-4 px-card pb-3 pt-5">
          <div className="min-w-0">
            <h2 id={id} className="text-lg font-bold text-ink">
              {title}
            </h2>
            {description && <p className="mt-1 text-sm text-muted">{description}</p>}
          </div>
          <IconButton label="Close" onClick={onClose} className="-mr-2 -mt-1">
            <X className="size-5" />
          </IconButton>
        </div>
        <div className="overflow-y-auto px-card pb-6 pt-1">{children}</div>
        {footer && (
          <div className="flex flex-wrap justify-end gap-3 border-t border-line px-card py-4">{footer}</div>
        )}
      </div>
    </div>
  );
}

/* ================= Role gate (demo) ================= */

/**
 * Shows children only to the given roles. Anyone else sees a friendly panel with one-click
 * buttons to switch the demo to a role that can use the page.
 */
export function RoleGate({
  allow,
  children,
  title,
  text,
}: {
  allow: Role[];
  children: ReactNode;
  title?: string;
  text?: string;
}) {
  const { role } = useMe();
  const setRole = useDemo((s) => s.setRole);
  if (allow.includes(role)) return <>{children}</>;
  const roles = allow.filter((r) => r !== "visitor");
  return (
    <div className="page py-16 sm:py-24">
      <EmptyState
        title={title ?? `This page is for ${roles.map((r) => ROLE_LABEL[r].toLowerCase() + "s").join(" and ")}`}
        text={text ?? "This is a demo, so you can switch roles in one click."}
        action={
          <div className="flex flex-wrap justify-center gap-3">
            {roles.map((r) => (
              <Button key={r} onClick={() => setRole(r)}>
                Continue as {ROLE_LABEL[r]}
              </Button>
            ))}
          </div>
        }
      />
    </div>
  );
}
