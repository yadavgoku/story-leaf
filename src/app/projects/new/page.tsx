"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { CalendarDays, Eye, LoaderCircle, ShieldCheck } from "lucide-react";
import { Art } from "@/components/Art";
import { CoverPicker, type CoverValue } from "@/components/projects/CoverPicker";
import { ProjectPreviewCard } from "@/components/projects/ProjectPreviewCard";
import {
  DEFAULT_COVER,
  POST_BUDGETS,
  dateInputToIso,
  localDateInput,
} from "@/components/projects/helpers";
import { Button, Field, Input, PageHeader, RoleGate, Select, Textarea } from "@/components/ui";
import { ART } from "@/lib/art";
import { useDemo } from "@/lib/store";
import { cn, usePageTitle } from "@/lib/utils";

export default function NewProjectPage() {
  usePageTitle("Post a Book Project");
  return (
    <RoleGate
      allow={["author"]}
      title="Posting a project is for authors"
      text="This is a demo, so you can switch to the author account (Emma Clarke) in one click."
    >
      <PostProjectForm />
    </RoleGate>
  );
}

type FieldKey = "title" | "concept" | "ageGroup" | "style" | "genre" | "pages" | "budget" | "deadline";
const ORDER: FieldKey[] = ["title", "concept", "ageGroup", "style", "genre", "pages", "budget", "deadline"];
const CONCEPT_MAX = 1000;

const errorRing = "border-red-300 focus:border-red-400 focus:ring-red-100";

function PostProjectForm() {
  const router = useRouter();
  const taxonomy = useDemo((s) => s.taxonomy);
  const postProject = useDemo((s) => s.postProject);

  const [title, setTitle] = useState("");
  const [concept, setConcept] = useState("");
  const [ageGroup, setAgeGroup] = useState("");
  const [style, setStyle] = useState("");
  const [genre, setGenre] = useState("");
  const [pages, setPages] = useState("32");
  const [budget, setBudget] = useState("");
  const [deadline, setDeadline] = useState("");
  const [cover, setCover] = useState<CoverValue | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const tomorrow = useMemo(() => localDateInput(1), []);
  const range = POST_BUDGETS.find((b) => b.id === budget);

  const errors = useMemo(() => {
    const e: Partial<Record<FieldKey, string>> = {};
    const t = title.trim();
    if (!t) e.title = "Give your project a title.";
    else if (t.length < 3) e.title = "Use at least 3 characters.";
    const c = concept.trim();
    if (!c) e.concept = "Tell illustrators what your story is about.";
    else if (c.length < 40) e.concept = "Add a little more detail: the story, the main character and the mood (40 characters or more).";
    if (!ageGroup) e.ageGroup = "Choose an age group.";
    if (!style) e.style = "Choose an illustration style.";
    if (!genre) e.genre = "Choose a genre.";
    const n = Number(pages);
    if (!pages.trim() || !Number.isInteger(n) || n < 1 || n > 200) e.pages = "Enter a number from 1 to 200.";
    if (!budget) e.budget = "Choose a budget range.";
    if (!deadline) e.deadline = "Choose a deadline.";
    else if (deadline < tomorrow) e.deadline = "Pick a date from tomorrow onwards.";
    return e;
  }, [title, concept, ageGroup, style, genre, pages, budget, deadline, tomorrow]);

  const err = (k: FieldKey) => (submitted ? errors[k] : undefined);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSubmitted(true);
    const first = ORDER.find((k) => errors[k]);
    if (first) {
      const el = document.getElementById(`f-${first}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus({ preventScroll: true });
      return;
    }
    const chosen = cover ?? DEFAULT_COVER;
    setSaving(true);
    // A short pause so the button state reads like a real save.
    window.setTimeout(() => {
      const id = postProject({
        title: title.trim(),
        concept: concept.trim(),
        ageGroup,
        style,
        genre,
        pages: Number(pages),
        budgetMin: range!.min,
        budgetMax: range!.max,
        deadline: dateInputToIso(deadline),
        cover: chosen.src,
        coverPosition: chosen.position,
      });
      router.push(`/projects/${id}`);
    }, 450);
  }

  const preview = cover ?? DEFAULT_COVER;

  return (
    <div className="page pb-24 pt-page">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px] xl:gap-16 2xl:grid-cols-[minmax(0,1fr)_520px]">
        <div className="min-w-0 max-w-2xl lg:max-w-none">
          <PageHeader
            back={{ href: "/projects", label: "Back to Projects" }}
            title="Post a Book Project"
            subtitle="Tell illustrators about your book idea."
          />

          {/* Small screens: the illustration moves above the form */}
          <div className="relative mt-6 h-40 overflow-hidden rounded-2xl bg-cream sm:h-56 lg:hidden">
            <Art src={ART.bookStack.src} position="50% 36%" eager />
          </div>

          <form onSubmit={submit} noValidate className="mt-8 space-y-6">
            <Field label="Project Title" required htmlFor="f-title" error={err("title")}>
              <Input
                id="f-title"
                value={title}
                maxLength={80}
                autoComplete="off"
                placeholder="e.g. The Little Explorer"
                onChange={(e) => setTitle(e.target.value)}
                aria-invalid={!!err("title")}
                className={cn(err("title") && errorRing)}
              />
            </Field>

            <Field label="Concept / Description" required htmlFor="f-concept" error={err("concept")}>
              <div className="relative">
                <Textarea
                  id="f-concept"
                  value={concept}
                  rows={5}
                  maxLength={CONCEPT_MAX}
                  placeholder="Share your story idea..."
                  onChange={(e) => setConcept(e.target.value)}
                  aria-invalid={!!err("concept")}
                  className={cn("min-h-36 pb-8", err("concept") && errorRing)}
                />
                <span
                  className={cn(
                    "pointer-events-none absolute bottom-2.5 right-3.5 text-xs tabular-nums",
                    concept.length >= CONCEPT_MAX ? "font-semibold text-amber-600" : "text-faint"
                  )}
                >
                  {concept.length}/{CONCEPT_MAX}
                </span>
              </div>
            </Field>

            <div className="grid gap-6 sm:grid-cols-2">
              <Field label="Age Group" required htmlFor="f-ageGroup" error={err("ageGroup")}>
                <Select
                  id="f-ageGroup"
                  value={ageGroup}
                  onChange={(e) => setAgeGroup(e.target.value)}
                  aria-invalid={!!err("ageGroup")}
                  className={cn(err("ageGroup") && errorRing)}
                >
                  <option value="" disabled>
                    Select age range
                  </option>
                  {taxonomy.ageGroups.map((a) => (
                    <option key={a} value={a} className="text-ink">
                      {a}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Illustration Style" required htmlFor="f-style" error={err("style")}>
                <Select
                  id="f-style"
                  value={style}
                  onChange={(e) => setStyle(e.target.value)}
                  aria-invalid={!!err("style")}
                  className={cn(err("style") && errorRing)}
                >
                  <option value="" disabled>
                    Select style
                  </option>
                  {taxonomy.styles.map((s) => (
                    <option key={s} value={s} className="text-ink">
                      {s}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <Field label="Genre" required htmlFor="f-genre" error={err("genre")}>
                <Select
                  id="f-genre"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  aria-invalid={!!err("genre")}
                  className={cn(err("genre") && errorRing)}
                >
                  <option value="" disabled>
                    Select genre
                  </option>
                  {taxonomy.genres.map((g) => (
                    <option key={g} value={g} className="text-ink">
                      {g}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Illustrated pages" htmlFor="f-pages" error={err("pages")}>
                <Input
                  id="f-pages"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={200}
                  value={pages}
                  placeholder="e.g. 32"
                  onChange={(e) => setPages(e.target.value)}
                  aria-invalid={!!err("pages")}
                  className={cn(err("pages") && errorRing)}
                />
              </Field>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <Field label="Budget Range" required htmlFor="f-budget" error={err("budget")}>
                <Select
                  id="f-budget"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  aria-invalid={!!err("budget")}
                  className={cn(err("budget") && errorRing)}
                >
                  <option value="" disabled>
                    Select range
                  </option>
                  {POST_BUDGETS.map((b) => (
                    <option key={b.id} value={b.id} className="text-ink">
                      {b.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Deadline" required htmlFor="f-deadline" error={err("deadline")}>
                <DateInput
                  id="f-deadline"
                  value={deadline}
                  min={tomorrow}
                  onChange={setDeadline}
                  invalid={!!err("deadline")}
                />
              </Field>
            </div>

            <Field label="Add a Cover Image (optional)">
              <CoverPicker value={cover} onChange={setCover} />
            </Field>

            <div className="flex flex-col-reverse gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2 text-meta leading-snug text-muted sm:max-w-xs">
                <ShieldCheck className="mt-px size-4 shrink-0 text-brand-600" />
                An admin reviews new projects before illustrators can see them.
              </p>
              <Button type="submit" size="lg" className="w-full sm:w-auto sm:min-w-48" disabled={saving}>
                {saving && <LoaderCircle className="size-4 animate-spin" />}
                {saving ? "Posting…" : "Post Project"}
              </Button>
            </div>
          </form>
        </div>

        {/* Desktop: the tall illustration from the reference, then a live card preview that follows the form. */}
        <aside className="hidden lg:block">
          <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-cream shadow-card">
            <Art src={ART.bookStack.src} position="50% 42%" eager />
          </div>
          <div className="sticky top-24 mt-8">
            <div>
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink-2">
                <Eye className="size-4 text-muted" />
                How illustrators will see it
              </p>
              <ProjectPreviewCard
                title={title.trim()}
                ageGroup={ageGroup}
                genre={genre}
                budget={range?.label}
                deadline={deadline ? dateInputToIso(deadline) : undefined}
                cover={preview.src}
                coverPosition={preview.position}
              />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

/** Date field styled like the reference ("📅 Select date"), opening the native picker on click. */
function DateInput({
  id,
  value,
  min,
  onChange,
  invalid,
}: {
  id: string;
  value: string;
  min: string;
  onChange: (v: string) => void;
  invalid?: boolean;
}) {
  return (
    <div className="relative">
      <Input
        id={id}
        type="date"
        min={min}
        value={value}
        aria-invalid={invalid}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker?.();
          } catch {
            /* older browsers: the native control still works */
          }
        }}
        className={cn(
          "peer pl-10 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-50",
          !value && "text-transparent focus:text-ink",
          invalid && errorRing
        )}
      />
      <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted" />
      {!value && (
        <span className="pointer-events-none absolute left-10 top-1/2 -translate-y-1/2 text-body text-faint peer-focus:hidden">
          Select date
        </span>
      )}
    </div>
  );
}
