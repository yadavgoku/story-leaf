"use client";

import { useEffect, useState } from "react";
import { EmailActivityCard } from "@/components/messages/EmailActivityCard";
import { EmailPreviewCard } from "@/components/messages/EmailPreviewCard";
import { EmailSettingsCard } from "@/components/messages/EmailSettingsCard";
import { NotificationFeed } from "@/components/messages/NotificationFeed";
import { PageHeader, RoleGate } from "@/components/ui";
import { useMe } from "@/lib/store";
import { usePageTitle } from "@/lib/utils";

export default function NotificationsPage() {
  usePageTitle("Notifications");
  return (
    <RoleGate allow={["author", "illustrator", "admin"]} title="Sign in to see your notifications">
      <Notifications />
    </RoleGate>
  );
}

function Notifications() {
  const { isAdmin } = useMe();
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(false), 1600);
    return () => clearTimeout(t);
  }, [flash]);

  const manage = () => {
    document.getElementById("email-settings")?.scrollIntoView({ behavior: "smooth", block: "start" });
    setFlash(true);
  };

  return (
    <div className="page pb-24 pt-page">
      <PageHeader
        title="Notifications"
        subtitle="In-app alerts, plus the emails we send for new applications, invitations and messages."
      />
      {/* Desktop: email settings across the top, then in-app alerts beside the email preview.
          Mobile: alerts first, then settings, then the preview. */}
      <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-x-8 lg:gap-y-8">
        <div className="order-2 min-w-0 lg:order-1 lg:col-span-2">
          <EmailSettingsCard id="email-settings" highlight={flash} />
        </div>
        <div className="order-1 min-w-0 space-y-6 lg:order-2 lg:space-y-8">
          <NotificationFeed />
          {isAdmin && <EmailActivityCard />}
        </div>
        <div className="order-3 min-w-0">
          <EmailPreviewCard onManage={manage} />
        </div>
      </div>
    </div>
  );
}
