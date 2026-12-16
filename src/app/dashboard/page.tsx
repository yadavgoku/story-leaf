"use client";

import { RotateCcw } from "lucide-react";
import { AuthorDashboard } from "@/components/dashboard/AuthorDashboard";
import { IllustratorDashboard } from "@/components/dashboard/IllustratorDashboard";
import { Button, EmptyState, RoleGate } from "@/components/ui";
import { useDemo, useMe } from "@/lib/store";
import { usePageTitle } from "@/lib/utils";

export default function DashboardPage() {
  usePageTitle("Dashboard");
  return (
    <RoleGate
      allow={["author", "illustrator"]}
      title="Your dashboard is for authors and illustrators"
      text="Pick a role to see the projects, applications, invitations and messages waiting for you."
    >
      <Dashboard />
    </RoleGate>
  );
}

function Dashboard() {
  const { author, illustrator } = useMe();
  const resetDemo = useDemo((s) => s.resetDemo);
  if (author) return <AuthorDashboard author={author} />;
  if (illustrator) return <IllustratorDashboard illustrator={illustrator} />;
  return (
    <div className="page py-16 sm:py-24">
      <EmptyState
        title="We couldn't find your account"
        text="It may have been removed from this demo. Reset the sample data to start again."
        action={
          <Button variant="secondary" onClick={resetDemo}>
            <RotateCcw className="size-4" /> Reset Demo Data
          </Button>
        }
      />
    </div>
  );
}
