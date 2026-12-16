"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  ImagePlus,
  Mail,
  MapPin,
  PenLine,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Art, Avatar } from "@/components/Art";
import { IllustratorCard } from "@/components/cards";
import { ImageDrop } from "@/components/ImageDrop";
import { artPosition } from "@/components/illustrators/PortfolioGallery";
import { Lightbox } from "@/components/Lightbox";
import {
  Button,
  ButtonLink,
  Card,
  ChoiceChip,
  EmptyState,
  Field,
  Input,
  PageHeader,
  RoleGate,
  StatusBadge,
  Tabs,
  Tag,
  Textarea,
} from "@/components/ui";
import { ART } from "@/lib/art";
import { useDemo, useMe } from "@/lib/store";
import type { Author, Availability, AvatarSpec, Illustrator, ModStatus } from "@/lib/types";
import { budgetLabel, cn, getQueryParam, initials, monthYear, swatch, usePageTitle } from "@/lib/utils";

export default function ProfilePage() {
  usePageTitle("Your profile");
  return (
    <RoleGate
      allow={["author", "illustrator"]}
      title="Profiles are for authors and illustrators"
      text="This is a demo, so you can switch to one of the sample accounts in one click."
    >
      <Editor />
    </RoleGate>
  );
}

function Editor() {
  const { author, illustrator } = useMe();
  if (illustrator) return <IllustratorEditor key={illustrator.id} me={illustrator} />;
  if (author) return <AuthorEditor key={author.id} me={author} />;
  return null;
}

/* ================= shared bits ================= */

const BIO_MAX = 600;

const pad = (n: number) => String(n).padStart(2, "0");
/** ISO -> yyyy-mm-dd for <input type="date"> (local time) */
const toDateInput = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const fromDateInput = (v: string) => new Date(`${v}T10:00:00`).toISOString();
const daysFromToday = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toDateInput(d.toISOString());
};

const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

function SectionTitle({ title, text, aside }: { title: string; text?: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        {text && <p className="mt-1 text-sm text-muted">{text}</p>}
      </div>
      {aside}
    </div>
  );
}

function SaveBar({ dirty, onDiscard, onSave }: { dirty: boolean; onDiscard: () => void; onSave: () => void }) {
  return (
    <div className="mt-8 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-end">
      {dirty && (
        <Button variant="ghost" onClick={onDiscard}>
          Discard Changes
        </Button>
      )}
      <Button onClick={onSave}>
        <Check className="size-4" />
        Save Changes
      </Button>
    </div>
  );
}

function Unsaved({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-meta font-medium text-amber-700">
      <span className="size-1.5 rounded-full bg-amber-500" />
      Unsaved changes
    </span>
  );
}

const STATUS_NOTE: Partial<Record<ModStatus, { icon: ReactNode; box: string; title: string; text: string }>> = {
  pending: {
    icon: <Clock className="size-5" />,
    box: "border-amber-200 bg-amber-50 text-amber-900",
    title: "Your profile is waiting for review",
    text: "An admin approves new profiles before they appear on the platform. Finish your profile in the meantime.",
  },
  hidden: {
    icon: <EyeOff className="size-5" />,
    box: "border-line-strong bg-canvas text-ink",
    title: "Your profile is hidden",
    text: "Others can't see it right now. Check your email from the team for details.",
  },
  removed: {
    icon: <Trash2 className="size-5" />,
    box: "border-red-200 bg-red-50 text-red-900",
    title: "Your profile was removed",
    text: "It didn't meet the community guidelines and isn't shown anywhere on the platform.",
  },
};

function StatusNote({ status }: { status: ModStatus }) {
  const n = STATUS_NOTE[status];
  if (!n) return null;
  return (
    <div className={cn("mt-6 flex items-start gap-3 rounded-2xl border p-4", n.box)}>
      <span className="mt-0.5 shrink-0 opacity-80">{n.icon}</span>
      <div>
        <p className="text-sm font-semibold">{n.title}</p>
        <p className="mt-0.5 text-meta opacity-80">{n.text}</p>
      </div>
    </div>
  );
}

/** Avatar preview + upload box + reset to initials */
function AvatarField({
  spec,
  name,
  onChange,
}: {
  spec: AvatarSpec;
  name: string;
  onChange: (spec: AvatarSpec) => void;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
      <div className="flex items-center gap-4 sm:flex-col sm:gap-2.5">
        <Avatar spec={spec} name={name || "You"} size={96} className="rounded-full shadow-card" />
        {spec.src ? (
          <button
            type="button"
            onClick={() => onChange({ initials: initials(name || "You"), color: swatch(name || "You") })}
            className="text-meta font-semibold text-muted hover:text-red-600"
          >
            Remove photo
          </button>
        ) : (
          <span className="text-meta text-faint">Initials for now</span>
        )}
      </div>
      <ImageDrop
        compact
        className="flex-1"
        label="Upload a photo or a piece of your art"
        hint="Square images work best · PNG or JPG up to 5MB"
        onImages={(urls) => urls[0] && onChange({ src: urls[0] })}
      />
    </div>
  );
}

function EmailField({ email }: { email: string }) {
  return (
    <Field
      label="Email"
      hint={
        <>
          Notifications go here.{" "}
          <Link href="/notifications" className="font-semibold text-brand-700 hover:underline">
            Email settings
          </Link>
        </>
      }
    >
      <div className="relative">
        <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <Input value={email} disabled readOnly className="pl-10" />
      </div>
    </Field>
  );
}

/* ================= illustrator ================= */

type Tab = "profile" | "rates" | "portfolio";

interface Draft {
  name: string;
  displayName: string;
  tagline: string;
  location: string;
  bio: string;
  avatar: AvatarSpec;
  cover: string;
  coverPosition?: string;
  styles: string[];
  genres: string[];
  ageGroups: string[];
  rateMin: string;
  rateMax: string;
  availability: Availability;
  availableFrom: string;
}

const draftOf = (i: Illustrator): Draft => ({
  name: i.name,
  displayName: i.displayName,
  tagline: i.tagline,
  location: i.location,
  bio: i.bio,
  avatar: i.avatar,
  cover: i.cover,
  coverPosition: i.coverPosition,
  styles: i.styles,
  genres: i.genres,
  ageGroups: i.ageGroups,
  rateMin: String(i.rateMin),
  rateMax: String(i.rateMax),
  availability: i.availability,
  availableFrom: toDateInput(i.availableFrom),
});

function patchOf(d: Draft, fallback: Illustrator): Partial<Illustrator> {
  const min = Number(d.rateMin);
  const max = Number(d.rateMax);
  return {
    name: d.name.trim() || fallback.name,
    displayName: d.displayName.trim() || fallback.displayName,
    tagline: d.tagline.trim(),
    location: d.location.trim(),
    bio: d.bio.trim(),
    avatar: d.avatar,
    cover: d.cover,
    coverPosition: d.coverPosition,
    styles: d.styles,
    genres: d.genres,
    ageGroups: d.ageGroups,
    rateMin: min > 0 ? Math.round(min) : fallback.rateMin,
    rateMax: max > 0 ? Math.round(max) : fallback.rateMax,
    availability: d.availability,
    availableFrom: d.availability === "available" || !d.availableFrom ? undefined : fromDateInput(d.availableFrom),
  };
}

const AVAILABILITY: { id: Availability; label: string; text: string }[] = [
  { id: "available", label: "Available now", text: "Open to new book projects" },
  { id: "from", label: "Available from a date", text: "Finishing current work first" },
  { id: "booked", label: "Booked until", text: "Not taking projects for now" },
];

/** Short titles for the sample artworks (demo quick action) */
const SAMPLE_TITLES: Record<string, string> = {
  [ART.whale.src]: "Humpback lullaby",
  [ART.astronaut.src]: "Little astronaut",
  [ART.bookStack.src]: "Paper planes",
  [ART.forestFriends.src]: "Woodland welcome",
  [ART.foxReading.src]: "Stories by firefly light",
  [ART.autumnFox.src]: "Autumn fox",
  [ART.floatingCastle.src]: "Castle above the clouds",
  [ART.woodlandCottage.src]: "Cottage at the end of the lane",
  [ART.panorama.src]: "Morning in the valley",
  [ART.hero.src]: "Reading on the hill",
  [ART.booksCastle.src]: "Once upon a page",
};

const titleFromFile = (f?: File) => {
  const base = (f?.name ?? "").replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
  return base ? base.charAt(0).toUpperCase() + base.slice(1) : "Untitled artwork";
};

function IllustratorEditor({ me }: { me: Illustrator }) {
  const taxonomy = useDemo((s) => s.taxonomy);
  const updateIllustrator = useDemo((s) => s.updateIllustrator);
  const pushToast = useDemo((s) => s.pushToast);

  const [tab, setTab] = useState<Tab>(() => {
    const t = getQueryParam("tab");
    return t === "rates" || t === "portfolio" ? t : "profile";
  });
  const [draft, setDraft] = useState<Draft>(() => draftOf(me));
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  const savedDraft = useMemo(() => draftOf(me), [me]);
  const dirty = !sameJson(draft, savedDraft);

  const min = Number(draft.rateMin);
  const max = Number(draft.rateMax);
  const errors = {
    displayName: draft.displayName.trim() ? undefined : "Add the name authors will see",
    rate:
      !(min > 0) || !(max > 0)
        ? "Enter both rates"
        : min > max
          ? "The minimum can't be higher than the maximum"
          : undefined,
    date: draft.availability !== "available" && !draft.availableFrom ? "Pick a date" : undefined,
  };

  const save = () => {
    if (errors.displayName) {
      setTab("profile");
      pushToast({ kind: "error", title: "Add a display name", body: "It's the name authors see in search." });
      return;
    }
    if (errors.rate || errors.date) {
      setTab("rates");
      pushToast({ kind: "error", title: "Check your rates and availability", body: errors.rate ?? errors.date });
      return;
    }
    const patch = patchOf(draft, me);
    updateIllustrator(me.id, patch);
    setDraft(draftOf({ ...me, ...patch }));
    pushToast({ kind: "success", title: "Profile saved", body: "Authors now see your latest details." });
  };
  const discard = () => setDraft(savedDraft);

  const preview: Illustrator = useMemo(() => ({ ...me, ...patchOf(draft, me) }), [me, draft]);

  return (
    <div className="page pb-28 pt-page">
      <PageHeader
        title={
          <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-2">
            Your profile
            <StatusBadge status={me.status} className="translate-y-px" />
          </span>
        }
        subtitle="Your public page and your card in search. Authors see the saved version."
        actions={
          <>
            <Unsaved show={dirty} />
            <ButtonLink href={`/illustrators/${me.id}`} variant="secondary">
              <Eye className="size-4" />
              View Public Profile
            </ButtonLink>
            <Button onClick={save}>Save Changes</Button>
          </>
        }
      />
      <StatusNote status={me.status} />

      <Tabs<Tab>
        className="mt-8"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "profile", label: "Profile" },
          { id: "rates", label: "Styles & rates" },
          { id: "portfolio", label: "Portfolio", count: me.portfolio.length },
        ]}
      />

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:gap-10">
        <div className="min-w-0 animate-fade-in" key={tab}>
          {tab === "profile" && (
            <Card className="p-card-sm sm:p-8">
              <SectionTitle title="Public details" text="Shown at the top of your profile and on your card in search." />
              <div className="mt-6">
                <AvatarField spec={draft.avatar} name={draft.displayName} onChange={(avatar) => set({ avatar })} />
              </div>
              <div className="mt-7 grid gap-5 sm:grid-cols-2">
                <Field label="Display name" required htmlFor="p-display" error={errors.displayName} hint="Your studio name or your own name.">
                  <Input id="p-display" value={draft.displayName} onChange={(e) => set({ displayName: e.target.value })} />
                </Field>
                <Field label="Your name" htmlFor="p-name" hint="Used in messages and invitations.">
                  <Input id="p-name" value={draft.name} onChange={(e) => set({ name: e.target.value })} />
                </Field>
                <Field label="Tagline" htmlFor="p-tagline">
                  <Input
                    id="p-tagline"
                    value={draft.tagline}
                    placeholder="e.g. Children's Book Illustrator"
                    onChange={(e) => set({ tagline: e.target.value })}
                  />
                </Field>
                <Field label="Location" htmlFor="p-location">
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
                    <Input
                      id="p-location"
                      value={draft.location}
                      placeholder="City, Country"
                      className="pl-10"
                      onChange={(e) => set({ location: e.target.value })}
                    />
                  </div>
                </Field>
                <Field label="Bio" htmlFor="p-bio" className="sm:col-span-2" aside={`${draft.bio.length}/${BIO_MAX}`}>
                  <Textarea
                    id="p-bio"
                    rows={5}
                    maxLength={BIO_MAX}
                    value={draft.bio}
                    placeholder="How you work, what you love to draw, and the books you've illustrated."
                    onChange={(e) => set({ bio: e.target.value })}
                  />
                </Field>
                <div className="sm:col-span-2">
                  <EmailField email={me.email} />
                </div>
              </div>

              <div className="mt-8 border-t border-line pt-7">
                <SectionTitle title="Cover banner" text="The wide picture at the top of your profile. Pick one of your pieces." />
                <div className="relative mt-5 h-28 overflow-hidden rounded-xl bg-canvas sm:h-32">
                  <Art src={draft.cover} position={draft.coverPosition ?? artPosition(draft.cover)} />
                  <span className="absolute bottom-2.5 left-2.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-ink-2 shadow-sm">
                    Preview
                  </span>
                </div>
                <CoverPicker
                  value={draft.cover}
                  options={[draft.cover, me.cover, ART.panorama.src, ...me.portfolio.map((p) => p.src)]}
                  onPick={(src) => set({ cover: src, coverPosition: src === me.cover ? me.coverPosition : undefined })}
                />
              </div>
              <SaveBar dirty={dirty} onDiscard={discard} onSave={save} />
            </Card>
          )}

          {tab === "rates" && (
            <Card className="p-card-sm sm:p-8">
              <SectionTitle title="Styles" text="Authors filter by style first. Pick the ones you're known for." aside={<Count n={draft.styles.length} />} />
              <ChipGroup options={taxonomy.styles} value={draft.styles} onToggle={(v) => set({ styles: toggle(draft.styles, v) })} />

              <div className="mt-8 border-t border-line pt-7">
                <SectionTitle title="Genres" text="The kinds of stories you enjoy illustrating." aside={<Count n={draft.genres.length} />} />
                <ChipGroup options={taxonomy.genres} value={draft.genres} onToggle={(v) => set({ genres: toggle(draft.genres, v) })} />
              </div>

              <div className="mt-8 border-t border-line pt-7">
                <SectionTitle title="Age groups" text="Who your pictures are for." aside={<Count n={draft.ageGroups.length} />} />
                <ChipGroup
                  options={taxonomy.ageGroups}
                  value={draft.ageGroups}
                  onToggle={(v) => set({ ageGroups: toggle(draft.ageGroups, v) })}
                />
              </div>

              <div className="mt-8 border-t border-line pt-7">
                <SectionTitle title="Rate per illustrated page" text="Shown as a range on your card. Authors search by price per page." />
                <div className="mt-5 grid max-w-md grid-cols-2 gap-4">
                  <MoneyField label="From" id="r-min" value={draft.rateMin} onChange={(v) => set({ rateMin: v })} invalid={!!errors.rate} />
                  <MoneyField label="To" id="r-max" value={draft.rateMax} onChange={(v) => set({ rateMax: v })} invalid={!!errors.rate} />
                </div>
                {errors.rate ? (
                  <p className="mt-2 text-meta text-red-600">{errors.rate}</p>
                ) : (
                  <p className="mt-2.5 text-meta text-muted">
                    A 32-page picture book comes to about{" "}
                    <span className="font-semibold text-ink-2">{budgetLabel(min * 32, max * 32)}</span> at these rates.
                  </p>
                )}
              </div>

              <div className="mt-8 border-t border-line pt-7">
                <SectionTitle title="Availability" text="Authors can search for illustrators who are free now or soon." />
                <div role="radiogroup" aria-label="Availability" className="mt-5 grid gap-3 sm:grid-cols-3">
                  {AVAILABILITY.map((o) => {
                    const on = draft.availability === o.id;
                    return (
                      <button
                        key={o.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() =>
                          set({
                            availability: o.id,
                            availableFrom:
                              o.id === "available" ? draft.availableFrom : draft.availableFrom || daysFromToday(o.id === "from" ? 30 : 90),
                          })
                        }
                        className={cn(
                          "flex flex-col gap-1 rounded-xl border p-4 text-left transition-colors",
                          on
                            ? "border-brand-600 bg-brand-50/60 ring-1 ring-brand-600"
                            : "border-line-strong bg-white hover:border-ink-2/40"
                        )}
                      >
                        <span className="flex w-full items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-ink">{o.label}</span>
                          <span
                            aria-hidden
                            className={cn(
                              "flex size-[18px] shrink-0 items-center justify-center rounded-full border-2",
                              on ? "border-brand-600" : "border-line-strong"
                            )}
                          >
                            {on && <span className="size-2 rounded-full bg-brand-600" />}
                          </span>
                        </span>
                        <span className="text-meta text-muted">{o.text}</span>
                      </button>
                    );
                  })}
                </div>
                {draft.availability !== "available" && (
                  <Field
                    label={draft.availability === "from" ? "Available from" : "Booked until"}
                    htmlFor="r-date"
                    error={errors.date}
                    hint={
                      draft.availableFrom
                        ? draft.availability === "from"
                          ? "Your card will say “From” this date."
                          : `Your profile will say “Booked until ${monthYear(fromDateInput(draft.availableFrom))}”.`
                        : undefined
                    }
                    className="mt-5 max-w-xs"
                  >
                    <Input
                      id="r-date"
                      type="date"
                      min={daysFromToday(1)}
                      value={draft.availableFrom}
                      onChange={(e) => set({ availableFrom: e.target.value })}
                    />
                  </Field>
                )}
              </div>
              <SaveBar dirty={dirty} onDiscard={discard} onSave={save} />
            </Card>
          )}

          {tab === "portfolio" && <PortfolioManager me={me} />}
        </div>

        {/* Live preview */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm font-semibold text-ink">Live preview</p>
            <p className="text-xs text-muted">Your card in search</p>
          </div>
          <IllustratorCard illustrator={preview} className="mt-3" />
          <p className="mt-3 text-meta leading-relaxed text-muted">
            The first three portfolio pieces appear on your card, so lead with your strongest work.
          </p>
          <Link
            href={`/illustrators/${me.id}`}
            className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
          >
            Open your public profile <ArrowRight className="size-4" />
          </Link>
        </aside>
      </div>
    </div>
  );
}

function Count({ n }: { n: number }) {
  return (
    <span className="shrink-0 rounded-full bg-sand px-2.5 py-1 text-xs font-semibold text-ink-2">
      {n} selected
    </span>
  );
}

function ChipGroup({ options, value, onToggle }: { options: string[]; value: string[]; onToggle: (v: string) => void }) {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {options.map((o) => (
        <ChoiceChip key={o} selected={value.includes(o)} onClick={() => onToggle(o)}>
          {o}
        </ChoiceChip>
      ))}
    </div>
  );
}

function MoneyField({
  label,
  id,
  value,
  onChange,
  invalid,
}: {
  label: string;
  id: string;
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
}) {
  return (
    <Field label={label} htmlFor={id}>
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-body text-muted">$</span>
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          min={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            "pl-8 pr-16 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
            invalid && "border-red-300 focus:border-red-400 focus:ring-red-100"
          )}
        />
        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-muted">/ page</span>
      </div>
    </Field>
  );
}

function CoverPicker({ value, options, onPick }: { value: string; options: string[]; onPick: (src: string) => void }) {
  const unique = Array.from(new Set(options));
  return (
    <div className="no-scrollbar -mx-1 mt-3 flex gap-3 overflow-x-auto px-1 py-1">
      {unique.map((src, k) => {
        const on = src === value;
        return (
          <button
            key={`${k}-${src.slice(-24)}`}
            type="button"
            aria-pressed={on}
            aria-label="Use as cover banner"
            onClick={() => onPick(src)}
            className={cn(
              "relative h-14 w-28 shrink-0 overflow-hidden rounded-lg bg-canvas transition",
              on ? "ring-2 ring-brand-600 ring-offset-2" : "ring-1 ring-line hover:ring-line-strong"
            )}
          >
            <Art src={src} position={artPosition(src)} />
            {on && (
              <span className="absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full bg-brand-600 text-white shadow-sm">
                <Check className="size-3" strokeWidth={3} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------- portfolio ---------------- */

function PortfolioManager({ me }: { me: Illustrator }) {
  const addPortfolioItems = useDemo((s) => s.addPortfolioItems);
  const pushToast = useDemo((s) => s.pushToast);
  const [shown, setShown] = useState<number | null>(null);
  const items = me.portfolio;
  const images = useMemo(() => items.map((p) => ({ src: p.src, title: p.title })), [items]);

  const addSamples = () => {
    const have = new Set(items.map((p) => p.src));
    const fresh = Object.keys(SAMPLE_TITLES).filter((src) => !have.has(src)).slice(0, 3);
    if (!fresh.length) {
      pushToast({ kind: "info", title: "Every sample artwork is already in your portfolio" });
      return;
    }
    addPortfolioItems(me.id, fresh.map((src) => ({ src, title: SAMPLE_TITLES[src]! })));
    pushToast({
      kind: "success",
      title: `${fresh.length} sample artwork${fresh.length === 1 ? "" : "s"} added`,
      body: "New pieces go first. Use the arrows to reorder.",
    });
  };

  return (
    <Card className="p-card-sm sm:p-8">
      <SectionTitle
        title="Portfolio"
        text={
          <>
            <span className="font-semibold text-ink-2">
              {items.length} artwork{items.length === 1 ? "" : "s"}
            </span>{" "}
            · Uploads are resized in your browser, so big files stay quick to load.
          </>
        }
        aside={
          <Button variant="soft" size="sm" onClick={addSamples} className="shrink-0">
            <Sparkles className="size-4" />
            <span className="hidden sm:inline">Use Sample Artwork</span>
            <span className="sm:hidden">Samples</span>
          </Button>
        }
      />

      <ImageDrop
        multiple
        className="mt-6"
        label="Drag & drop artwork or click to upload"
        hint="PNG, JPG or WebP up to 5MB each · up to 12 at a time"
        onImages={(urls, files) => {
          addPortfolioItems(
            me.id,
            urls.map((src, k) => ({ src, title: titleFromFile(files[k]) }))
          );
          pushToast({
            kind: "success",
            title: `${urls.length} artwork${urls.length === 1 ? "" : "s"} added`,
            body: "Click a title to rename it.",
          });
        }}
      />

      {items.length ? (
        <ul className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((p, k) => (
            <PortfolioTile
              key={p.id}
              me={me}
              index={k}
              total={items.length}
              onOpen={() => setShown(k)}
            />
          ))}
        </ul>
      ) : (
        <EmptyState
          className="mt-7"
          icon={<ImagePlus />}
          title="Your portfolio is empty"
          text="Upload a few finished pieces. Authors decide in seconds, so lead with your strongest work."
          action={
            <Button variant="secondary" onClick={addSamples}>
              <Sparkles className="size-4" />
              Use Sample Artwork
            </Button>
          }
        />
      )}
      <Lightbox images={images} index={shown} onIndex={setShown} />
    </Card>
  );
}

function PortfolioTile({
  me,
  index,
  total,
  onOpen,
}: {
  me: Illustrator;
  index: number;
  total: number;
  onOpen: () => void;
}) {
  const item = me.portfolio[index]!;
  const updateIllustrator = useDemo((s) => s.updateIllustrator);
  const movePortfolioItem = useDemo((s) => s.movePortfolioItem);
  const removePortfolioItem = useDemo((s) => s.removePortfolioItem);
  const pushToast = useDemo((s) => s.pushToast);
  const [title, setTitle] = useState(item.title);
  const [lastSaved, setLastSaved] = useState(item.title);
  if (item.title !== lastSaved) {
    // title changed elsewhere (e.g. reorder kept the same tile) – follow the store
    setLastSaved(item.title);
    setTitle(item.title);
  }

  const commit = () => {
    const next = title.trim() || "Untitled artwork";
    setTitle(next);
    if (next === item.title) return;
    const fresh = useDemo.getState().illustrators.find((x) => x.id === me.id);
    if (!fresh) return;
    updateIllustrator(me.id, { portfolio: fresh.portfolio.map((p) => (p.id === item.id ? { ...p, title: next } : p)) });
    pushToast({ kind: "success", title: "Title updated" });
  };

  const iconBtn =
    "flex size-7 items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-canvas hover:text-ink disabled:pointer-events-none disabled:opacity-30";

  return (
    <li className="group overflow-hidden rounded-xl border border-line bg-white shadow-card">
      <div className="relative aspect-[4/3] overflow-hidden bg-canvas">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Preview “${item.title}”`}
          className="absolute inset-0 overflow-hidden"
        >
          <Art
            src={item.src}
            alt={item.title}
            position={artPosition(item.src)}
            className="transition duration-500 group-hover:scale-[1.03]"
          />
        </button>
        {index < 3 && (
          <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-ink-2 shadow-sm">
            {index === 0 ? "Lead image" : "On your card"}
          </span>
        )}
        <div className="absolute right-2 top-2 flex items-center gap-0.5 rounded-full bg-white/95 p-0.5 shadow-sm ring-1 ring-black/5">
          <button
            type="button"
            aria-label="Move earlier"
            title="Move earlier"
            disabled={index === 0}
            onClick={() => movePortfolioItem(me.id, item.id, -1)}
            className={iconBtn}
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Move later"
            title="Move later"
            disabled={index === total - 1}
            onClick={() => movePortfolioItem(me.id, item.id, 1)}
            className={iconBtn}
          >
            <ChevronRight className="size-4" />
          </button>
          <span className="mx-0.5 h-4 w-px bg-line" aria-hidden />
          <button
            type="button"
            aria-label="Remove artwork"
            title="Remove"
            onClick={() => {
              removePortfolioItem(me.id, item.id);
              pushToast({ kind: "success", title: "Artwork removed", body: `“${item.title}” is no longer in your portfolio.` });
            }}
            className={cn(iconBtn, "hover:bg-red-50 hover:text-red-600")}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
      <label className="relative block p-2">
        <span className="sr-only">Artwork title</span>
        <input
          value={title}
          title={title}
          maxLength={60}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            if (e.key === "Escape") {
              setTitle(item.title);
              (e.target as HTMLInputElement).blur();
            }
          }}
          className="peer h-9 w-full rounded-lg border border-transparent bg-transparent pl-2 pr-8 text-sm font-medium text-ink outline-none transition-colors hover:border-line focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
        />
        <PenLine className="pointer-events-none absolute right-4 top-1/2 size-3.5 -translate-y-1/2 text-faint peer-focus:hidden" />
      </label>
    </li>
  );
}

/* ================= author ================= */

interface AuthorDraft {
  name: string;
  location: string;
  bio: string;
  genres: string[];
  avatar: AvatarSpec;
}

const authorDraftOf = (a: Author): AuthorDraft => ({
  name: a.name,
  location: a.location,
  bio: a.bio,
  genres: a.genres,
  avatar: a.avatar,
});

function AuthorEditor({ me }: { me: Author }) {
  const taxonomy = useDemo((s) => s.taxonomy);
  const projects = useDemo((s) => s.projects);
  const updateAuthor = useDemo((s) => s.updateAuthor);
  const pushToast = useDemo((s) => s.pushToast);

  const [draft, setDraft] = useState<AuthorDraft>(() => authorDraftOf(me));
  const set = (patch: Partial<AuthorDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const savedDraft = useMemo(() => authorDraftOf(me), [me]);
  const dirty = !sameJson(draft, savedDraft);
  const nameError = draft.name.trim() ? undefined : "Add your name";

  const mine = useMemo(
    () =>
      projects
        .filter((p) => p.authorId === me.id && p.status !== "removed")
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [projects, me.id]
  );
  const live = mine.filter((p) => p.status === "approved").length;
  const cover = mine.find((p) => p.status === "approved") ?? mine[0];

  const save = () => {
    if (nameError) {
      pushToast({ kind: "error", title: "Add your name", body: "Illustrators see it on your projects and messages." });
      return;
    }
    const patch: Partial<Author> = {
      name: draft.name.trim(),
      location: draft.location.trim(),
      bio: draft.bio.trim(),
      genres: draft.genres,
      avatar: draft.avatar,
    };
    updateAuthor(me.id, patch);
    setDraft(authorDraftOf({ ...me, ...patch }));
    pushToast({ kind: "success", title: "Profile saved", body: "Illustrators now see your latest details." });
  };

  return (
    <div className="page pb-28 pt-page">
      <PageHeader
        title={
          <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-2">
            Your profile
            <StatusBadge status={me.status} className="translate-y-px" />
          </span>
        }
        subtitle="Illustrators see this when you invite them or reply to their application."
        actions={
          <>
            <Unsaved show={dirty} />
            <Button onClick={save}>Save Changes</Button>
          </>
        }
      />
      <StatusNote status={me.status} />

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:gap-10">
        <Card className="min-w-0 p-card-sm sm:p-8">
          <SectionTitle title="About you" text="A friendly introduction helps illustrators say yes." />
          <div className="mt-6">
            <AvatarField spec={draft.avatar} name={draft.name} onChange={(avatar) => set({ avatar })} />
          </div>
          <div className="mt-7 grid gap-5 sm:grid-cols-2">
            <Field label="Name" required htmlFor="a-name" error={nameError}>
              <Input id="a-name" value={draft.name} onChange={(e) => set({ name: e.target.value })} />
            </Field>
            <Field label="Location" htmlFor="a-location">
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
                <Input
                  id="a-location"
                  value={draft.location}
                  placeholder="City, Country"
                  className="pl-10"
                  onChange={(e) => set({ location: e.target.value })}
                />
              </div>
            </Field>
            <Field label="Bio" htmlFor="a-bio" className="sm:col-span-2" aside={`${draft.bio.length}/${BIO_MAX}`}>
              <Textarea
                id="a-bio"
                rows={5}
                maxLength={BIO_MAX}
                value={draft.bio}
                placeholder="What you write, who you write for, and what you're working on now."
                onChange={(e) => set({ bio: e.target.value })}
              />
            </Field>
            <div className="sm:col-span-2">
              <EmailField email={me.email} />
            </div>
          </div>

          <div className="mt-8 border-t border-line pt-7">
            <SectionTitle title="What you write" text="Genres you write in. We use them to suggest illustrators." aside={<Count n={draft.genres.length} />} />
            <ChipGroup options={taxonomy.genres} value={draft.genres} onToggle={(v) => set({ genres: toggle(draft.genres, v) })} />
          </div>
          <SaveBar dirty={dirty} onDiscard={() => setDraft(savedDraft)} onSave={save} />
        </Card>

        {/* Preview */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm font-semibold text-ink">Live preview</p>
            <p className="text-xs text-muted">What illustrators see</p>
          </div>
          <Card className="mt-3 overflow-hidden">
            <div className="relative h-28 bg-canvas">
              <Art src={cover?.cover ?? ART.bookStack.src} position={cover?.coverPosition ?? artPosition(cover?.cover ?? "")} />
            </div>
            <div className="px-card-sm pb-5">
              <div className="-mt-9">
                <Avatar spec={draft.avatar} name={draft.name || "You"} size={72} ring />
              </div>
              <p className="mt-2 text-lead font-bold text-ink">{draft.name.trim() || "Your name"}</p>
              <p className="mt-0.5 flex items-center gap-1 text-meta text-muted">
                Author
                {draft.location.trim() && (
                  <>
                    <span aria-hidden>·</span>
                    <MapPin className="size-3.5" />
                    {draft.location.trim()}
                  </>
                )}
              </p>
              <p className={cn("mt-3 line-clamp-4 text-sm leading-relaxed", draft.bio.trim() ? "text-ink-2" : "text-faint")}>
                {draft.bio.trim() || "Your bio appears here."}
              </p>
              {draft.genres.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {draft.genres.map((g) => (
                    <Tag key={g}>{g}</Tag>
                  ))}
                </div>
              )}
              <div className="mt-5 grid grid-cols-2 divide-x divide-line rounded-xl border border-line text-center">
                <div className="px-3 py-2.5">
                  <p className="text-base font-bold text-ink">{live}</p>
                  <p className="text-xs text-muted">Live projects</p>
                </div>
                <div className="px-3 py-2.5">
                  <p className="text-base font-bold text-ink">{monthYear(me.joinedAt)}</p>
                  <p className="text-xs text-muted">Member since</p>
                </div>
              </div>
            </div>
          </Card>
          <Link
            href="/dashboard"
            className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
          >
            Manage your projects <ArrowRight className="size-4" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
