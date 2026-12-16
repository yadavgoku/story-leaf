"use client";

import { Baby, BookOpen, Info, Palette } from "lucide-react";
import { TaxonomyCard } from "@/components/admin/TaxonomyCard";
import { usePageTitle } from "@/lib/utils";

export default function TaxonomyPage() {
  usePageTitle("Styles, genres & ages");
  return (
    <div className="page pb-28 pt-page">
      <p className="max-w-2xl text-body text-ink-2">
        These lists power the sign-up forms, project forms and search filters.
      </p>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-3">
        <TaxonomyCard
          list="styles"
          title="Styles"
          noun="style"
          icon={<Palette />}
          description="Style tags on illustrator profiles, the style of each project and the Style filter."
        />
        <TaxonomyCard
          list="genres"
          title="Genres"
          noun="genre"
          icon={<BookOpen />}
          description="Genres on projects and profiles, used to match projects to illustrators."
        />
        <TaxonomyCard
          list="ageGroups"
          title="Age groups"
          noun="age group"
          icon={<Baby />}
          description="The reader age on every project and the Age Group filter."
        />
      </div>

      <p className="mt-8 flex items-start gap-2 text-meta text-muted">
        <Info className="mt-px size-4 shrink-0" />
        Renaming updates every project and illustrator profile that uses the value. Deleting only takes it off the lists:
        existing projects and profiles keep it. The order here is the order people see.
      </p>
    </div>
  );
}
