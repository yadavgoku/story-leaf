"use client";

import { Heart } from "lucide-react";
import { Button, type ButtonSize } from "@/components/ui";
import { useDemo, useFavourites } from "@/lib/store";
import { cn } from "@/lib/utils";

/** Outlined "♡ Save" pill from the design reference (illustrator profile / messages header). */
export function SaveButton({
  projectId,
  size = "lg",
  className,
  label = "Save",
}: {
  projectId: string;
  size?: ButtonSize;
  className?: string;
  label?: string;
}) {
  const favs = useFavourites();
  const toggle = useDemo((s) => s.toggleFavourite);
  const saved = favs.projects.includes(projectId);
  return (
    <Button
      variant="secondary"
      size={size}
      aria-pressed={saved}
      onClick={() => toggle("projects", projectId)}
      className={cn(saved && "border-rose-200 bg-rose-50/60 hover:bg-rose-50", className)}
    >
      <Heart
        className={cn(
          size === "sm" ? "size-4" : "size-[18px]",
          "transition-transform active:scale-90",
          saved ? "fill-rose-500 text-rose-500" : "text-ink-2"
        )}
        strokeWidth={2}
      />
      {saved ? "Saved" : label}
    </Button>
  );
}
