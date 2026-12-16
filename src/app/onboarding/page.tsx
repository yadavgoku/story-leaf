"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CalendarX2,
  Check,
  CircleCheck,
  Hourglass,
  Mail,
  Pencil,
  Plus,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { Art, Avatar } from "@/components/Art";
import { IllustratorCard } from "@/components/cards";
import {
  AuthorPreview,
  AvatarField,
  ChipPicker,
  LocationInput,
  PortfolioEditor,
  PreviewLabel,
  RadioCard,
  RateInput,
  ReviewNote,
  StepCard,
  StepSection,
  WizardShell,
  daysFromToday,
  fromDateInput,
  toDateInput,
  type DraftItem,
} from "@/components/auth/onboarding";
import { Badge, Button, ButtonLink, Field, Input, RoleGate, StatusBadge, Tag, Textarea } from "@/components/ui";
import { ART } from "@/lib/art";
import { useDemo, useMe } from "@/lib/store";
import type { Author, Availability, AvatarSpec, Illustrator } from "@/lib/types";
import { at, availabilityOf, cn, fullMoney, initials, rateLabel, swatch, usePageTitle } from "@/lib/utils";

const BIO_MAX = 600;
type Errors = Partial<Record<string, string>>;

const scrollTop = () => window.scrollTo({ top: 0, behavior: "smooth" });
const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;
const errorClass = "border-red-400 focus:border-red-500 focus:ring-red-100";

/** Saved avatar: the upload, or initials on a colour */
const finalAvatar = (a: AvatarSpec, name: string): AvatarSpec =>
  a.src ? a : { initials: initials(name || "?"), color: a.color ?? swatch(name || "?") };

export default function OnboardingPage() {
  usePageTitle("Set up your profile");
  return (
    <RoleGate
      allow={["author", "illustrator"]}
      title="Profile setup is for authors and illustrators"
      text="Create an account to set up your profile. In this demo you can also continue as a sample author or illustrator."
    >
      <Onboarding />
    </RoleGate>
  );
}

function Onboarding() {
  const { author, illustrator } = useMe();
  if (illustrator) return <IllustratorWizard key={illustrator.id} me={illustrator} />;
  if (author) return <AuthorWizard key={author.id} me={author} />;
  return null;
}

/* ====================================================================== */
/* Illustrator: Profile → Styles → Rates & availability → Portfolio        */
/* ====================================================================== */

interface IllustratorDraft {
  displayName: string;
  tagline: string;
  location: string;
  bio: string;
  avatar: AvatarSpec;
  styles: string[];
  genres: string[];
  ageGroups: string[];
  rateMin: string;
  rateMax: string;
  availability: Availability;
  /** yyyy-mm-dd for "from" / "booked" */
  date: string;
  portfolio: DraftItem[];
}

const ILLUSTRATOR_STEPS = ["Profile", "Styles", "Rates & availability", "Portfolio"];

function validateIllustrator(d: IllustratorDraft, step: number): Errors {
  const e: Errors = {};
  if (step === 0) {
    if (d.displayName.trim().length < 2) e.displayName = "Add the name authors will see on your profile.";
    if (d.bio.length > BIO_MAX) e.bio = `Keep your bio under ${BIO_MAX} characters.`;
  }
  if (step === 1 && !d.styles.length) e.styles = "Pick at least one illustration style.";
  if (step === 2) {
    const min = Number(d.rateMin);
    const max = Number(d.rateMax);
    if (d.rateMin === "" || !Number.isFinite(min) || min < 5) e.rateMin = "Enter at least $5 per page.";
    if (d.rateMax === "" || !Number.isFinite(max)) e.rateMax = "Enter your highest rate per page.";
    else if (!e.rateMin && max < min) e.rateMax = "This can't be lower than your minimum.";
    else if (max > 2000) e.rateMax = "Enter a rate per page, up to $2,000.";
    if (d.availability !== "available") {
      if (!d.date) e.date = "Choose a date.";
      else if (d.date < daysFromToday(0)) e.date = "Choose a date from today onwards.";
    }
  }
  if (step === 3 && !d.portfolio.length) e.portfolio = "Add at least one image so authors can see your work.";
  return e;
}

const AVAILABILITY: { id: Availability; icon: LucideIcon; title: string; text: string }[] = [
  { id: "available", icon: CircleCheck, title: "Available now", text: "Ready to start a new book." },
  { id: "from", icon: CalendarClock, title: "Available from a date", text: "Finishing a book, free soon." },
  { id: "booked", icon: CalendarX2, title: "Booked until a date", text: "Fully booked for a while." },
];

function IllustratorWizard({ me }: { me: Illustrator }) {
  const taxonomy = useDemo((s) => s.taxonomy);
  const updateIllustrator = useDemo((s) => s.updateIllustrator);
  const addPortfolioItems = useDemo((s) => s.addPortfolioItems);
  const pushToast = useDemo((s) => s.pushToast);
  const router = useRouter();

  const [d, setD] = useState<IllustratorDraft>(() => ({
    displayName: me.displayName,
    tagline: me.tagline,
    location: me.location,
    bio: me.bio,
    avatar: me.avatar,
    styles: me.styles,
    genres: me.genres,
    ageGroups: me.ageGroups,
    rateMin: String(me.rateMin),
    rateMax: String(me.rateMax),
    availability: me.availability,
    date: me.availableFrom ? toDateInput(me.availableFrom) : "",
    portfolio: me.portfolio.map((p) => ({ ...p, isNew: false })),
  }));
  const [step, setStep] = useState(0);
  const [maxStep, setMaxStep] = useState(0);
  const [tried, setTried] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const [approved] = useState(me.status === "approved");

  const set = <K extends keyof IllustratorDraft>(k: K, v: IllustratorDraft[K]) => setD((x) => ({ ...x, [k]: v }));
  const errors = useMemo(() => validateIllustrator(d, step), [d, step]);
  const shown: Errors = tried.includes(step) ? errors : {};

  const preview: Illustrator = useMemo(
    () => ({
      ...me,
      displayName: d.displayName.trim() || "Your studio name",
      tagline: d.tagline.trim() || "Children's Book Illustrator",
      location: d.location.trim(),
      bio: d.bio,
      avatar: d.avatar.src ? d.avatar : { color: d.avatar.color ?? swatch(d.displayName || "?") },
      styles: d.styles,
      genres: d.genres,
      ageGroups: d.ageGroups,
      rateMin: Number(d.rateMin) || 0,
      rateMax: Number(d.rateMax) || 0,
      availability: d.availability,
      availableFrom: d.availability === "available" ? undefined : d.date ? fromDateInput(d.date) : at(30),
      portfolio: d.portfolio.map(({ id, src, title }) => ({ id, src, title })),
    }),
    [me, d]
  );

  const finish = () => {
    for (let k = 0; k < ILLUSTRATOR_STEPS.length; k++) {
      if (Object.keys(validateIllustrator(d, k)).length) {
        setStep(k);
        setTried((t) => [...t, k]);
        return;
      }
    }
    const name = d.displayName.trim();
    const keep = d.portfolio
      .filter((p) => !p.isNew)
      .map(({ id, src, title }) => ({ id, src, title: title.trim() || "Untitled" }));
    const added = d.portfolio.filter((p) => p.isNew).map(({ src, title }) => ({ src, title: title.trim() || "Untitled" }));
    updateIllustrator(me.id, {
      displayName: name,
      tagline: d.tagline.trim() || "Children's Book Illustrator",
      location: d.location.trim(),
      bio: d.bio.trim(),
      avatar: finalAvatar(d.avatar, name),
      styles: d.styles,
      genres: d.genres,
      ageGroups: d.ageGroups,
      rateMin: Number(d.rateMin),
      rateMax: Number(d.rateMax),
      availability: d.availability,
      availableFrom: d.availability === "available" ? undefined : fromDateInput(d.date),
      portfolio: keep,
    });
    if (added.length) addPortfolioItems(me.id, added);
    pushToast(
      approved
        ? { kind: "success", title: "Profile saved", body: "Your changes are live on your public profile." }
        : { kind: "success", title: "Profile submitted for review", body: "We'll email you as soon as it's approved." }
    );
    setDone(true);
    scrollTop();
  };

  const go = (k: number) => {
    setStep(k);
    setMaxStep((m) => Math.max(m, k));
    scrollTop();
  };
  const next = () => {
    if (Object.keys(errors).length) return setTried((t) => [...t, step]);
    if (step === ILLUSTRATOR_STEPS.length - 1) return finish();
    go(step + 1);
  };
  const jump = (k: number) => {
    if (k > step && Object.keys(errors).length) return setTried((t) => [...t, step]);
    go(k);
  };

  if (done) return <DoneScreen role="illustrator" user={me} approved={approved} />;

  const rateMin = Number(d.rateMin);
  const rateMax = Number(d.rateMax);
  const rateErrors = validateIllustrator({ ...d, availability: "available" }, 2);
  const ratesOk = !rateErrors.rateMin && !rateErrors.rateMax;
  const avail = AVAILABILITY.find((a) => a.id === d.availability)!;

  return (
    <WizardShell
      eyebrow={`Welcome, ${firstName(me.name)}`}
      title={approved ? "Your illustrator profile" : "Set up your illustrator profile"}
      subtitle="Authors search by style, availability and price per page, so these details help the right projects find you."
      steps={ILLUSTRATOR_STEPS}
      step={step}
      maxStep={maxStep}
      onJump={jump}
      aside={
        <>
          <PreviewLabel>Live preview of your card</PreviewLabel>
          <div className="relative">
            <div inert className="pointer-events-none select-none">
              <IllustratorCard illustrator={preview} />
            </div>
            {!d.portfolio.length && (
              <div className="pointer-events-none absolute inset-x-0 top-0 flex aspect-[16/9] flex-col items-center justify-center gap-1 text-center">
                <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-muted shadow-sm">
                  Your artwork appears here
                </span>
              </div>
            )}
          </div>
          <ReviewNote approved={approved} role="illustrator" />
        </>
      }
    >
      <StepCard
        stepKey={step}
        title={
          ["Introduce yourself", "Your styles and specialities", "Rates and availability", "Your portfolio"][step]!
        }
        text={
          [
            "This is the first thing authors see on your profile and in search.",
            "Choose the tags authors use to filter illustrators.",
            "Set a price range per illustrated page and tell authors when you can start.",
            "Upload the pages, characters and covers you're proudest of.",
          ][step]
        }
        footer={
          <WizardFooter
            step={step}
            last={step === ILLUSTRATOR_STEPS.length - 1}
            approved={approved}
            onBack={() => go(step - 1)}
            onSkip={() => router.push("/dashboard")}
            onNext={next}
          />
        }
      >
        {step === 0 && (
          <div className="space-y-6">
            <StepSection title="Profile picture" aside="Optional">
              <AvatarField name={d.displayName} avatar={d.avatar} onChange={(a) => set("avatar", a)} />
            </StepSection>
            <StepSection title="About you">
              <div className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field
                    label="Public or studio name"
                    required
                    htmlFor="ob-display"
                    error={shown.displayName}
                    hint="Your own name works too."
                  >
                    <Input
                      id="ob-display"
                      value={d.displayName}
                      onChange={(e) => set("displayName", e.target.value)}
                      placeholder="e.g. Maya Illustrations"
                      maxLength={60}
                      className={cn(shown.displayName && errorClass)}
                    />
                  </Field>
                  <Field label="Tagline" htmlFor="ob-tagline" hint="One line under your name.">
                    <Input
                      id="ob-tagline"
                      value={d.tagline}
                      onChange={(e) => set("tagline", e.target.value)}
                      placeholder="e.g. Children's Book Illustrator"
                      maxLength={60}
                    />
                  </Field>
                </div>
                <Field label="Location" htmlFor="ob-location">
                  <LocationInput id="ob-location" value={d.location} onChange={(e) => set("location", e.target.value)} />
                </Field>
                <Field
                  label="Short bio"
                  htmlFor="ob-bio"
                  aside={`${d.bio.length}/${BIO_MAX}`}
                  error={shown.bio}
                  hint="Your medium, the stories you love to draw and how you like to work with authors."
                >
                  <Textarea
                    id="ob-bio"
                    rows={5}
                    value={d.bio}
                    onChange={(e) => set("bio", e.target.value)}
                    placeholder="I paint soft watercolour worlds for picture books…"
                    className={cn(shown.bio && errorClass)}
                  />
                </Field>
              </div>
            </StepSection>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-7">
            <StepSection
              title="Illustration styles *"
              aside={d.styles.length ? `${d.styles.length} selected` : "Pick at least one"}
              hint="Authors filter by style, so choose the ones you're known for."
            >
              <ChipPicker options={taxonomy.styles} value={d.styles} onChange={(v) => set("styles", v)} error={shown.styles} />
            </StepSection>
            <StepSection
              title="Genres you love"
              aside={d.genres.length ? `${d.genres.length} selected` : "Optional"}
            >
              <ChipPicker options={taxonomy.genres} value={d.genres} onChange={(v) => set("genres", v)} />
            </StepSection>
            <StepSection
              title="Age groups"
              aside={d.ageGroups.length ? `${d.ageGroups.length} selected` : "Optional"}
            >
              <ChipPicker options={taxonomy.ageGroups} value={d.ageGroups} onChange={(v) => set("ageGroups", v)} />
            </StepSection>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-7">
            <StepSection title="Rate per illustrated page" hint="Authors can filter illustrators by price range.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="From" htmlFor="ob-rate-min" error={shown.rateMin}>
                  <RateInput
                    id="ob-rate-min"
                    value={d.rateMin}
                    invalid={!!shown.rateMin}
                    onChange={(e) => set("rateMin", e.target.value)}
                  />
                </Field>
                <Field label="Up to" htmlFor="ob-rate-max" error={shown.rateMax}>
                  <RateInput
                    id="ob-rate-max"
                    value={d.rateMax}
                    invalid={!!shown.rateMax}
                    onChange={(e) => set("rateMax", e.target.value)}
                  />
                </Field>
              </div>
              <div
                className={cn(
                  "mt-4 flex items-center gap-4 rounded-xl px-4 py-3.5 transition-colors",
                  ratesOk ? "bg-brand-50/70" : "bg-canvas"
                )}
              >
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-full text-body font-bold",
                    ratesOk ? "bg-white text-brand-700 shadow-card" : "bg-white text-faint"
                  )}
                >
                  $
                </span>
                <div className="min-w-0" aria-live="polite">
                  <p className={cn("text-lead font-bold tracking-tight", ratesOk ? "text-ink" : "text-faint")}>
                    {ratesOk ? rateLabel(rateMin, rateMax) : "$– / page"}
                  </p>
                  <p className="text-meta text-muted">
                    {ratesOk
                      ? `For a 32-page picture book that's about ${fullMoney(rateMin * 32)} – ${fullMoney(rateMax * 32)}.`
                      : "Your price range shows here."}
                  </p>
                </div>
              </div>
            </StepSection>

            <StepSection title="Availability" hint="Shown as a badge on your card and profile.">
              <div role="radiogroup" aria-label="Availability" className="grid gap-3 sm:grid-cols-3">
                {AVAILABILITY.map((a) => (
                  <RadioCard
                    key={a.id}
                    icon={a.icon}
                    title={a.title}
                    text={a.text}
                    selected={d.availability === a.id}
                    onSelect={() =>
                      setD((x) => ({
                        ...x,
                        availability: a.id,
                        date:
                          a.id === "available"
                            ? x.date
                            : x.date && x.date >= daysFromToday(0)
                              ? x.date
                              : daysFromToday(a.id === "from" ? 30 : 60),
                      }))
                    }
                  />
                ))}
              </div>
              {d.availability !== "available" ? (
                <div className="mt-4 grid animate-fade-in items-start gap-4 sm:grid-cols-2">
                  <Field
                    label={d.availability === "from" ? "Available from" : "Booked until"}
                    htmlFor="ob-date"
                    required
                    error={shown.date}
                  >
                    <Input
                      id="ob-date"
                      type="date"
                      min={daysFromToday(0)}
                      value={d.date}
                      onChange={(e) => set("date", e.target.value)}
                      className={cn(shown.date && errorClass)}
                    />
                  </Field>
                  {d.date && !shown.date && (
                    <p className="flex items-center gap-2 text-meta text-muted sm:mt-8">
                      Authors will see
                      <Badge tone={availabilityOf({ availability: d.availability, availableFrom: fromDateInput(d.date) }).tone} dot>
                        {availabilityOf({ availability: d.availability, availableFrom: fromDateInput(d.date) }).label}
                      </Badge>
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-4 flex items-center gap-2 text-meta text-muted">
                  Authors will see
                  <Badge tone="green" dot>
                    {avail.title}
                  </Badge>
                </p>
              )}
            </StepSection>
          </div>
        )}

        {step === 3 && (
          <PortfolioEditor
            items={d.portfolio}
            onChange={(items) => set("portfolio", items)}
            error={shown.portfolio}
            onNoSamples={() =>
              pushToast({ kind: "info", title: "All the sample artwork is already in your portfolio" })
            }
          />
        )}
      </StepCard>
    </WizardShell>
  );
}

/* ====================================================================== */
/* Author: Profile → What you write → Review                              */
/* ====================================================================== */

/** The Author type has no age groups yet; the wizard stores them alongside the profile. */
type AuthorWithAges = Author & { ageGroups?: string[] };

interface AuthorDraft {
  name: string;
  location: string;
  bio: string;
  avatar: AvatarSpec;
  genres: string[];
  ageGroups: string[];
}

const AUTHOR_STEPS = ["Profile", "What you write", "Review"];

function validateAuthor(d: AuthorDraft, step: number): Errors {
  const e: Errors = {};
  if (step === 0) {
    if (d.name.trim().length < 2) e.name = "Enter your name.";
    if (d.bio.length > BIO_MAX) e.bio = `Keep your bio under ${BIO_MAX} characters.`;
  }
  if (step === 1 && !d.genres.length) e.genres = "Pick at least one genre.";
  return e;
}

function AuthorWizard({ me }: { me: AuthorWithAges }) {
  const taxonomy = useDemo((s) => s.taxonomy);
  const updateAuthor = useDemo((s) => s.updateAuthor);
  const pushToast = useDemo((s) => s.pushToast);
  const router = useRouter();

  const [d, setD] = useState<AuthorDraft>(() => ({
    name: me.name,
    location: me.location,
    bio: me.bio,
    avatar: me.avatar,
    genres: me.genres,
    ageGroups: me.ageGroups ?? [],
  }));
  const [step, setStep] = useState(0);
  const [maxStep, setMaxStep] = useState(0);
  const [tried, setTried] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const [approved] = useState(me.status === "approved");

  const set = <K extends keyof AuthorDraft>(k: K, v: AuthorDraft[K]) => setD((x) => ({ ...x, [k]: v }));
  const errors = useMemo(() => validateAuthor(d, step), [d, step]);
  const shown: Errors = tried.includes(step) ? errors : {};

  const finish = () => {
    for (let k = 0; k < AUTHOR_STEPS.length; k++) {
      if (Object.keys(validateAuthor(d, k)).length) {
        setStep(k);
        setTried((t) => [...t, k]);
        return;
      }
    }
    const name = d.name.trim().replace(/\s+/g, " ");
    const patch: Partial<AuthorWithAges> = {
      name,
      location: d.location.trim(),
      bio: d.bio.trim(),
      avatar: finalAvatar(d.avatar, name),
      genres: d.genres,
      ageGroups: d.ageGroups,
    };
    updateAuthor(me.id, patch);
    pushToast(
      approved
        ? { kind: "success", title: "Profile saved", body: "Your changes are live." }
        : { kind: "success", title: "Profile submitted for review", body: "We'll email you as soon as it's approved." }
    );
    setDone(true);
    scrollTop();
  };

  const go = (k: number) => {
    setStep(k);
    setMaxStep((m) => Math.max(m, k));
    scrollTop();
  };
  const next = () => {
    if (Object.keys(errors).length) return setTried((t) => [...t, step]);
    if (step === AUTHOR_STEPS.length - 1) return finish();
    go(step + 1);
  };
  const jump = (k: number) => {
    if (k > step && Object.keys(errors).length) return setTried((t) => [...t, step]);
    go(k);
  };

  if (done) return <DoneScreen role="author" user={me} approved={approved} />;

  const avatarShown: AvatarSpec = d.avatar.src ? d.avatar : { color: d.avatar.color ?? swatch(d.name || "?") };

  return (
    <WizardShell
      eyebrow={`Welcome, ${firstName(me.name)}`}
      title={approved ? "Your author profile" : "Set up your author profile"}
      subtitle="Illustrators read your profile when you invite them or when they look at your projects."
      steps={AUTHOR_STEPS}
      step={step}
      maxStep={maxStep}
      onJump={jump}
      aside={
        <>
          <PreviewLabel>Live preview</PreviewLabel>
          <AuthorPreview
            name={d.name}
            location={d.location}
            bio={d.bio}
            avatar={d.avatar}
            genres={d.genres}
            ageGroups={d.ageGroups}
          />
          <ReviewNote approved={approved} role="author" />
        </>
      }
    >
      <StepCard
        stepKey={step}
        title={["Introduce yourself", "What you write", "Review your profile"][step]!}
        text={
          [
            "Tell illustrators a little about you and your stories.",
            "Choose the genres and age groups your books are for.",
            approved
              ? "Check everything looks right, then save."
              : "Check everything looks right, then send your profile for review.",
          ][step]
        }
        footer={
          <WizardFooter
            step={step}
            last={step === AUTHOR_STEPS.length - 1}
            approved={approved}
            onBack={() => go(step - 1)}
            onSkip={() => router.push("/dashboard")}
            onNext={next}
          />
        }
      >
        {step === 0 && (
          <div className="space-y-6">
            <StepSection title="Profile picture" aside="Optional">
              <AvatarField name={d.name} avatar={d.avatar} onChange={(a) => set("avatar", a)} />
            </StepSection>
            <StepSection title="About you">
              <div className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Full name" required htmlFor="ob-name" error={shown.name}>
                    <Input
                      id="ob-name"
                      value={d.name}
                      onChange={(e) => set("name", e.target.value)}
                      placeholder="e.g. Emma Clarke"
                      maxLength={60}
                      autoComplete="name"
                      className={cn(shown.name && errorClass)}
                    />
                  </Field>
                  <Field label="Location" htmlFor="ob-location">
                    <LocationInput id="ob-location" value={d.location} onChange={(e) => set("location", e.target.value)} />
                  </Field>
                </div>
                <Field
                  label="Short bio"
                  htmlFor="ob-bio"
                  aside={`${d.bio.length}/${BIO_MAX}`}
                  error={shown.bio}
                  hint="What you write, who it's for and what you hope an illustrator brings to it."
                >
                  <Textarea
                    id="ob-bio"
                    rows={5}
                    value={d.bio}
                    onChange={(e) => set("bio", e.target.value)}
                    placeholder="Former teacher writing gentle picture books about nature and friendship…"
                    className={cn(shown.bio && errorClass)}
                  />
                </Field>
              </div>
            </StepSection>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-7">
            <StepSection
              title="Genres *"
              aside={d.genres.length ? `${d.genres.length} selected` : "Pick at least one"}
              hint="Illustrators often specialise, so this helps the right people say yes."
            >
              <ChipPicker options={taxonomy.genres} value={d.genres} onChange={(v) => set("genres", v)} error={shown.genres} />
            </StepSection>
            <StepSection title="Age groups" aside={d.ageGroups.length ? `${d.ageGroups.length} selected` : "Optional"}>
              <ChipPicker options={taxonomy.ageGroups} value={d.ageGroups} onChange={(v) => set("ageGroups", v)} />
            </StepSection>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <ReviewBlock title="Profile" onEdit={() => go(0)}>
              <div className="flex items-center gap-4">
                <Avatar spec={avatarShown} name={d.name || "?"} size={56} />
                <div className="min-w-0">
                  <p className="truncate text-body font-semibold text-ink">{d.name.trim()}</p>
                  <p className="truncate text-sm text-muted">{d.location.trim() || "No location added"}</p>
                </div>
              </div>
              <p className={cn("mt-4 text-sm leading-relaxed", d.bio.trim() ? "text-ink-2" : "italic text-faint")}>
                {d.bio.trim() || "No bio yet. You can add one any time from your profile."}
              </p>
            </ReviewBlock>
            <ReviewBlock title="What you write" onEdit={() => go(1)}>
              <dl className="space-y-3 text-sm">
                <div className="flex flex-col gap-2 sm:flex-row sm:gap-4">
                  <dt className="w-28 shrink-0 pt-1 text-muted">Genres</dt>
                  <dd className="flex flex-wrap gap-1.5">
                    {d.genres.map((g) => (
                      <Tag key={g}>{g}</Tag>
                    ))}
                  </dd>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:gap-4">
                  <dt className="w-28 shrink-0 pt-1 text-muted">Age groups</dt>
                  <dd className="flex flex-wrap gap-1.5">
                    {d.ageGroups.length ? (
                      d.ageGroups.map((a) => <Tag key={a}>{a}</Tag>)
                    ) : (
                      <span className="pt-1 italic text-faint">Any age</span>
                    )}
                  </dd>
                </div>
              </dl>
            </ReviewBlock>
            {!approved && (
              <p className="flex items-start gap-2.5 rounded-xl bg-canvas px-4 py-3 text-meta leading-relaxed text-muted">
                <ShieldCheck className="mt-px size-4 shrink-0 text-brand-600" />
                An admin approves new profiles before they&apos;re public. You can still post your first project while you
                wait.
              </p>
            )}
          </div>
        )}
      </StepCard>
    </WizardShell>
  );
}

function ReviewBlock({ title, onEdit, children }: { title: string; onEdit: () => void; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-line p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-ink-2">{title}</h3>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-meta font-semibold text-brand-700 transition-colors hover:bg-brand-50"
        >
          <Pencil className="size-3.5" />
          Edit
        </button>
      </div>
      {children}
    </div>
  );
}

/* ====================================================================== */
/* Shared                                                                  */
/* ====================================================================== */

function WizardFooter({
  step,
  last,
  approved,
  onBack,
  onSkip,
  onNext,
}: {
  step: number;
  last: boolean;
  approved: boolean;
  onBack: () => void;
  onSkip: () => void;
  onNext: () => void;
}) {
  return (
    <>
      {step === 0 ? (
        <Button variant="ghost" onClick={onSkip} className="-ml-3">
          {approved ? "Cancel" : "Skip for Now"}
        </Button>
      ) : (
        <Button variant="secondary" onClick={onBack}>
          <ArrowLeft className="size-4" />
          Back
        </Button>
      )}
      <Button onClick={onNext} className="min-w-[132px]">
        {last ? (
          <>
            <Check className="size-4" strokeWidth={2.5} />
            {approved ? "Save Profile" : "Submit for Review"}
          </>
        ) : (
          <>
            Continue
            <ArrowRight className="size-4" />
          </>
        )}
      </Button>
    </>
  );
}

function DoneScreen({
  role,
  user,
  approved,
}: {
  role: "author" | "illustrator";
  user: Author | Illustrator;
  approved: boolean;
}) {
  const router = useRouter();
  const setRole = useDemo((s) => s.setRole);
  const approveAsAdmin = () => {
    setRole("admin");
    router.push("/admin/moderation");
  };
  const timeline: { icon: LucideIcon; title: string; text: string; state: "done" | "now" | "next" }[] = [
    { icon: Check, title: "Profile submitted", text: "Your details are saved.", state: "done" },
    {
      icon: Hourglass,
      title: "Admin review",
      text: "An admin checks every new profile before it goes public.",
      state: "now",
    },
    {
      icon: Mail,
      title: role === "illustrator" ? "Authors can find you" : "Your profile goes live",
      text: `We'll email ${user.email} as soon as it's approved.`,
      state: "next",
    },
  ];

  return (
    <div className="page pb-24 pt-8 sm:pt-12">
      <div className="mx-auto grid max-w-[1040px] 2xl:max-w-[1280px] animate-fade-up overflow-hidden rounded-3xl border border-line bg-white shadow-lift md:grid-cols-[1fr_1.1fr]">
        <div className="relative aspect-[16/10] overflow-hidden bg-canvas md:aspect-auto md:min-h-[540px]">
          <Art src={ART.forestFriends.src} position="58% 40%" eager />
        </div>
        <div className="flex flex-col justify-center p-card sm:p-10">
          <div>
            {approved ? (
              <Badge tone="green" dot>
                Live
              </Badge>
            ) : (
              <StatusBadge status="pending" />
            )}
          </div>
          <h1 className="mt-4 text-balance text-title font-bold leading-tight tracking-tight text-ink">
            {approved ? "Your profile is up to date" : "Your profile is waiting for approval"}
          </h1>
          <p className="mt-3 text-body leading-relaxed text-muted">
            {approved
              ? `Thanks, ${firstName(user.name)}. Your changes are saved and already showing on your profile.`
              : `Thanks, ${firstName(user.name)}. An admin approves new profiles before they are public, so everyone on the platform is who they say they are.`}
          </p>

          {!approved && (
            <ol className="mt-7 space-y-0">
              {timeline.map((t, k) => (
                <li key={t.title} className="relative flex gap-3.5 pb-5 last:pb-0">
                  {k < timeline.length - 1 && (
                    <span aria-hidden className="absolute bottom-0.5 left-[15px] top-9 w-0.5 rounded-full bg-line" />
                  )}
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full",
                      t.state === "done" && "bg-brand-600 text-white",
                      t.state === "now" && "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20",
                      t.state === "next" && "bg-canvas text-muted"
                    )}
                  >
                    <t.icon className="size-4" strokeWidth={t.state === "done" ? 3 : 2} />
                  </span>
                  <div className="min-w-0 pt-1">
                    <p className={cn("text-sm font-semibold", t.state === "next" ? "text-ink-2" : "text-ink")}>{t.title}</p>
                    <p className="mt-0.5 break-words text-meta leading-snug text-muted">{t.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}

          <div className="mt-8 flex flex-col gap-3 min-[460px]:flex-row min-[460px]:flex-wrap">
            <ButtonLink href="/dashboard" size="lg">
              Go to Dashboard
              <ArrowRight className="size-[18px]" />
            </ButtonLink>
            {approved ? (
              role === "illustrator" ? (
                <ButtonLink href={`/illustrators/${user.id}`} variant="secondary" size="lg">
                  View Public Profile
                </ButtonLink>
              ) : (
                <ButtonLink href="/projects/new" variant="secondary" size="lg">
                  <Plus className="size-[18px]" />
                  Post a Project
                </ButtonLink>
              )
            ) : (
              <Button variant="secondary" size="lg" onClick={approveAsAdmin}>
                <ShieldCheck className="size-[18px]" />
                Approve It as Admin
              </Button>
            )}
          </div>
          {!approved && (
            <p className="mt-3 text-meta leading-snug text-faint">
              Demo shortcut: switches to the admin view, where your profile is waiting in the moderation queue.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
