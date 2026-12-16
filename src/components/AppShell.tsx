"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { DemoBar } from "@/components/DemoBar";
import { Footer } from "@/components/Footer";
import { LogoMark, Wordmark } from "@/components/Logo";
import { Navbar } from "@/components/Navbar";
import { PageBackground, pageArtFor } from "@/components/PageArt";
import { Toaster } from "@/components/Toaster";
import { useDemo } from "@/lib/store";
import type { Role } from "@/lib/types";

const ROLES: Role[] = ["visitor", "author", "illustrator", "admin"];

/**
 * The demo keeps its data in the browser, so pages render after mount (no server/client mismatch).
 * `?as=author|illustrator|admin|visitor` on any URL switches the demo role on load.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const path = usePathname();
  useEffect(() => {
    const as = new URLSearchParams(window.location.search).get("as") as Role | null;
    if (as && ROLES.includes(as)) useDemo.getState().setRole(as);
    setReady(true);
    // The old demo registered a service worker; replace it with the self-removing one.
    navigator.serviceWorker?.getRegistrations?.().then((regs) => regs.forEach((r) => r.update().catch(() => {})));
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-dvh flex-col">
        <div className="h-16 border-b border-line">
          <div className="page flex h-16 items-center gap-2">
            <LogoMark />
            <Wordmark />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative isolate flex min-h-dvh flex-col">
      <PageBackground />
      <Navbar />
      <main className="flex-1" data-art={pageArtFor(path) ? "" : undefined}>{children}</main>
      <Footer />
      <Toaster />
      <DemoBar />
    </div>
  );
}
