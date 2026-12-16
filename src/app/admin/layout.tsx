"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { usePendingCount } from "@/components/admin/parts";
import { RoleGate } from "@/components/ui";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/moderation", label: "Moderation", pending: true },
  { href: "/admin/taxonomy", label: "Styles, genres & ages" },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGate
      allow={["admin"]}
      title="The admin area is for admins"
      text="Approving profiles and projects, managing the lists and seeing activity is done here. This is a demo, so you can switch in one click."
    >
      <AdminFrame>{children}</AdminFrame>
    </RoleGate>
  );
}

function AdminFrame({ children }: { children: ReactNode }) {
  const path = usePathname();
  const pending = usePendingCount();
  return (
    <>
      <div className="page pt-page">
        <h1 className="text-title font-bold leading-tight tracking-tight text-ink">Admin</h1>
        <p className="mt-1.5 text-body text-muted">
          Approve new profiles and projects, keep the lists tidy and see how the marketplace is growing.
        </p>
        <nav aria-label="Admin sections" className="no-scrollbar mt-6 flex gap-5 overflow-x-auto border-b border-line sm:gap-7">
          {NAV.map((n) => {
            const active = n.href === "/admin" ? path === "/admin" : path === n.href || path.startsWith(n.href + "/");
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative -mb-px inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 pb-3 pt-1 text-meta font-semibold transition-colors sm:text-sm",
                  active ? "border-brand-600 text-brand-700" : "border-transparent text-muted hover:text-ink"
                )}
              >
                {n.label}
                {n.pending && pending.total > 0 && (
                  <span
                    className="rounded-full bg-amber-100 px-1.5 py-px text-[11px] font-bold text-amber-800"
                    aria-label={`${pending.total} waiting for review`}
                  >
                    {pending.total}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>
      {children}
    </>
  );
}
