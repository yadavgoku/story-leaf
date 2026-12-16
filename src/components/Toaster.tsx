"use client";

import { useEffect } from "react";
import { CircleAlert, CircleCheck, Info, Mail, X } from "lucide-react";
import { useDemo } from "@/lib/store";
import type { Toast } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICON = {
  success: <CircleCheck className="size-[18px]" />,
  email: <Mail className="size-[18px]" />,
  info: <Info className="size-[18px]" />,
  error: <CircleAlert className="size-[18px]" />,
};
const ICON_BG = {
  success: "bg-brand-50 text-brand-700",
  email: "bg-sky-50 text-sky-700",
  info: "bg-sand text-ink-2",
  error: "bg-red-50 text-red-600",
};

function ToastItem({ t }: { t: Toast }) {
  const dismiss = useDemo((s) => s.dismissToast);
  useEffect(() => {
    const timer = setTimeout(() => dismiss(t.id), t.kind === "email" ? 6000 : 4200);
    return () => clearTimeout(timer);
  }, [t.id, t.kind, dismiss]);
  return (
    <div
      role="status"
      className="pointer-events-auto flex w-full animate-fade-up items-start gap-3 rounded-2xl border border-line bg-white p-3.5 pr-2.5 shadow-pop"
    >
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", ICON_BG[t.kind])}>{ICON[t.kind]}</span>
      <div className="min-w-0 flex-1 pt-0.5">
        {t.kind === "email" && <p className="text-[11px] font-semibold text-sky-700">Email notification</p>}
        <p className="text-sm font-semibold leading-snug text-ink">{t.title}</p>
        {t.body && <p className="mt-0.5 text-meta leading-snug text-muted">{t.body}</p>}
      </div>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => dismiss(t.id)}
        className="flex size-7 shrink-0 items-center justify-center rounded-full text-faint hover:bg-canvas hover:text-ink"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

export function Toaster() {
  const toasts = useDemo((s) => s.toasts);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 top-[72px] z-[90] flex flex-col gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:top-auto sm:w-[380px]"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} t={t} />
      ))}
    </div>
  );
}
