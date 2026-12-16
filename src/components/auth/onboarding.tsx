"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { Check, ImagePlus, MapPin, Sparkles, Trash2, type LucideIcon } from "lucide-react";
import { Art, Avatar } from "@/components/Art";
import { ImageDrop } from "@/components/ImageDrop";
import { ChoiceChip, Input, Tag } from "@/components/ui";
import { ART } from "@/lib/art";
import type { AvatarSpec } from "@/lib/types";
import { cn, initials, swatch } from "@/lib/utils";

/* ---------- dates for <input type="date"> ---------- */

const pad = (n: number) => String(n).padStart(2, "0");
export const toDateInput = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
/** yyyy-mm-dd → ISO at local noon (so time zones never shift the day) */
export const fromDateInput = (v: string) => {
  const [y, m, d] = v.split("-").map(Number);
  return new Date(y!, m! - 1, d!, 12).toISOString();
};
export const daysFromToday = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toDateInput(d.toISOString());
};

/* ---------- wizard frame ---------- */

export function WizardShell({
  eyebrow,
  title,
  subtitle,
  steps,
  step,
  maxStep,
  onJump,
  aside,
  children,
}: {
  eyebrow: ReactNode;
  title: string;
  subtitle: string;
  steps: string[];
  step: number;
  maxStep: number;
  onJump: (n: number) => void;
  aside: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="page pb-24 pt-8 sm:pt-10">
      <div className="mx-auto max-w-[1120px] 2xl:max-w-[1400px]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-brand-700">{eyebrow}</p>
            <h1 className="mt-1 text-title font-bold leading-tight tracking-tight text-ink">{title}</h1>
            <p className="mt-1.5 max-w-3xl text-body text-muted">{subtitle}</p>
          </div>
          <p className="shrink-0 text-sm font-semibold text-ink-2">
            Step {step + 1} of {steps.length}
            <span className="font-medium text-muted sm:hidden"> · {steps[step]}</span>
          </p>
        </div>

        {/* Progress: one segment per step, labelled from sm up */}
        <ol className={cn("mt-6 grid gap-2 sm:gap-3", steps.length === 4 ? "grid-cols-4" : "grid-cols-3")}>
          {steps.map((label, k) => (
            <li key={label}>
              <button
                type="button"
                disabled={k > maxStep || k === step}
                onClick={() => onJump(k)}
                aria-current={k === step ? "step" : undefined}
                aria-label={`Step ${k + 1}: ${label}`}
                className="group block w-full text-left disabled:cursor-default"
              >
                <span className="block h-1.5 overflow-hidden rounded-full bg-line">
                  <span
                    className={cn(
                      "block h-full rounded-full bg-brand-600 transition-[width] duration-500 ease-out",
                      k <= step ? "w-full" : "w-0"
                    )}
                  />
                </span>
                <span
                  className={cn(
                    "mt-2.5 hidden items-center gap-2 text-meta font-semibold transition-colors sm:flex",
                    k === step ? "text-ink" : k < step ? "text-brand-700 group-hover:text-brand-800" : "text-faint"
                  )}
                >
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                      k < step
                        ? "bg-brand-600 text-white"
                        : k === step
                          ? "bg-ink text-white"
                          : "border border-line-strong bg-white text-faint"
                    )}
                  >
                    {k < step ? <Check className="size-3" strokeWidth={3.5} /> : k + 1}
                  </span>
                  <span className="truncate">{label}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:gap-10">
          <div className="min-w-0">{children}</div>
          <aside className="hidden lg:sticky lg:top-24 lg:block">{aside}</aside>
        </div>
      </div>
    </div>
  );
}

/** The white card that holds one step, with Back / Continue in its footer. */
export function StepCard({
  stepKey,
  title,
  text,
  footer,
  children,
}: {
  stepKey: string | number;
  title: string;
  text?: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-line bg-white shadow-card">
      <div key={stepKey} className="animate-fade-up">
        <div className="px-card-sm pt-6 sm:px-8 sm:pt-8">
          <h2 className="text-lg font-bold text-ink">{title}</h2>
          {text && <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>}
        </div>
        <div className="px-card-sm pb-8 pt-6 sm:px-8">{children}</div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line px-card-sm py-4 sm:px-8">{footer}</div>
    </section>
  );
}

/** Divides sections inside a step card */
export function StepSection({
  title,
  aside,
  hint,
  className,
  children,
}: {
  title: ReactNode;
  aside?: ReactNode;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className={cn("border-t border-line pt-6 first:border-t-0 first:pt-0", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 id={id} className="text-sm font-semibold text-ink-2">
          {title}
        </h3>
        {aside && <span className="shrink-0 text-xs text-faint">{aside}</span>}
      </div>
      {hint && <p className="mt-1 text-meta leading-snug text-muted">{hint}</p>}
      <div className="mt-3.5">{children}</div>
    </div>
  );
}

/* ---------- chips ---------- */

export function ChipPicker({
  options,
  value,
  onChange,
  error,
}: {
  options: string[];
  value: string[];
  onChange: (v: string[]) => void;
  error?: string;
}) {
  // Keep values that are no longer in the admin's list visible, so they can still be removed.
  const all = [...options, ...value.filter((v) => !options.includes(v))];
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {all.map((o) => {
          const on = value.includes(o);
          return (
            <ChoiceChip key={o} selected={on} onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])}>
              {o}
            </ChoiceChip>
          );
        })}
      </div>
      {error && <p className="mt-2.5 text-meta text-red-600">{error}</p>}
    </>
  );
}

/* ---------- radio cards ---------- */

export function RadioCard({
  selected,
  onSelect,
  icon: Icon,
  title,
  text,
}: {
  selected: boolean;
  onSelect: () => void;
  icon: LucideIcon;
  title: string;
  text: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex flex-col items-start rounded-xl border p-4 text-left transition-[border-color,background-color,box-shadow]",
        selected
          ? "border-brand-600 bg-brand-50/50 ring-4 ring-brand-100"
          : "border-line-strong bg-white hover:border-ink-2/40"
      )}
    >
      <span className="flex w-full items-center justify-between">
        <span
          className={cn(
            "flex size-9 items-center justify-center rounded-full transition-colors",
            selected ? "bg-brand-600 text-white" : "bg-canvas text-ink-2"
          )}
        >
          <Icon className="size-[18px]" />
        </span>
        <span
          className={cn(
            "flex size-5 items-center justify-center rounded-full border-2 transition-colors",
            selected ? "border-brand-600" : "border-line-strong"
          )}
        >
          {selected && <span className="size-2.5 rounded-full bg-brand-600" />}
        </span>
      </span>
      <span className="mt-3 text-sm font-semibold text-ink">{title}</span>
      <span className="mt-0.5 text-meta leading-snug text-muted">{text}</span>
    </button>
  );
}

/* ---------- inputs ---------- */

export function IconInput({
  icon: Icon,
  className,
  ...p
}: ComponentProps<"input"> & { icon: LucideIcon }) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-faint" />
      <Input className={cn("pl-10", className)} {...p} />
    </div>
  );
}

export function LocationInput(p: ComponentProps<"input">) {
  return <IconInput icon={MapPin} placeholder="City, country" autoComplete="address-level2" {...p} />;
}

/** "$ [ 35 ] / page" */
export function RateInput({ invalid, className, ...p }: ComponentProps<"input"> & { invalid?: boolean }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-body font-medium text-muted">$</span>
      <Input
        type="number"
        inputMode="numeric"
        min={5}
        max={2000}
        step={5}
        aria-invalid={invalid || undefined}
        className={cn(
          "pl-8 pr-16 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
          invalid && "border-red-400 focus:border-red-500 focus:ring-red-100",
          className
        )}
        {...p}
      />
      <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-muted">/ page</span>
    </div>
  );
}

/* ---------- avatar ---------- */

/** Avatar preview + compact upload box. Without an upload the avatar shows initials. */
export function AvatarField({
  name,
  avatar,
  onChange,
}: {
  name: string;
  avatar: AvatarSpec;
  onChange: (a: AvatarSpec) => void;
}) {
  const shown: AvatarSpec = avatar.src ? avatar : { color: avatar.color ?? swatch(name || "?") };
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
      <div className="flex items-center gap-4 sm:flex-col sm:gap-2.5">
        <Avatar spec={shown} name={name || "?"} size={96} ring className="rounded-full shadow-lift" />
        {avatar.src ? (
          <button
            type="button"
            onClick={() => onChange({ initials: initials(name || "?"), color: avatar.color ?? swatch(name || "?") })}
            className="inline-flex items-center gap-1.5 text-meta font-semibold text-muted transition-colors hover:text-red-600"
          >
            <Trash2 className="size-3.5" />
            Remove
          </button>
        ) : (
          <span className="text-meta text-muted sm:text-center">No picture yet</span>
        )}
      </div>
      <ImageDrop
        compact
        className="flex-1"
        onImages={([src]) => src && onChange({ src })}
        label={avatar.src ? "Replace your picture" : "Upload a profile picture"}
        hint="PNG or JPG up to 5MB. A square image works best."
      />
    </div>
  );
}

/* ---------- portfolio ---------- */

export interface DraftItem {
  id: string;
  src: string;
  title: string;
  /** Not saved yet: added with addPortfolioItems on finish */
  isNew: boolean;
}

const SAMPLES: [string, string][] = [
  [ART.floatingCastle.src, "Castle above the clouds"],
  [ART.autumnFox.src, "Fox in an autumn meadow"],
  [ART.woodlandCottage.src, "Cottage on Hedgehog Lane"],
  [ART.forestFriends.src, "Woodland welcome"],
  [ART.whale.src, "Humpback lullaby"],
  [ART.foxReading.src, "Stories by firefly light"],
  [ART.astronaut.src, "Little astronaut"],
  [ART.bookStack.src, "Paper planes"],
];

/** Focal points for the wide sample artworks whose left side is mostly white paper */
const FOCUS: Record<string, string> = {
  [ART.hero.src]: "82% 50%",
  [ART.booksCastle.src]: "72% 50%",
  [ART.panorama.src]: "62% 50%",
};

/** "castle_final-v2.jpg" → "Castle final v2"; camera names like IMG_2041 → "" */
function titleFromFile(name?: string) {
  if (!name) return "";
  const base = name
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!base || /^(img|dsc|dscn|image|photo|screenshot|scan|pxl)\b/i.test(base) || /^[\d\s]+$/.test(base)) return "";
  return base.charAt(0).toUpperCase() + base.slice(1);
}

let seq = 0;
const draftId = () => `draft-${Date.now().toString(36)}-${seq++}`;

export function PortfolioEditor({
  items,
  onChange,
  error,
  onNoSamples,
}: {
  items: DraftItem[];
  onChange: (items: DraftItem[]) => void;
  error?: string;
  onNoSamples: () => void;
}) {
  const addSamples = () => {
    const have = new Set(items.map((i) => i.src));
    const picks = SAMPLES.filter(([src]) => !have.has(src)).slice(0, 3);
    if (!picks.length) return onNoSamples();
    onChange([...picks.map(([src, title]) => ({ id: draftId(), src, title, isNew: true })), ...items]);
  };
  return (
    <div>
      <ImageDrop
        multiple
        onImages={(urls, files) =>
          onChange([
            ...urls.map((src, k) => ({ id: draftId(), src, title: titleFromFile(files[k]?.name), isNew: true })),
            ...items,
          ])
        }
        label="Drag & drop or upload your artwork"
        hint="PNG, JPG or WebP up to 5MB each. Pick several at once."
        className={cn(error && "border-red-300 bg-red-50/40")}
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className={cn("text-meta", error ? "font-medium text-red-600" : "text-muted")}>
          {error ??
            (items.length
              ? `${items.length} image${items.length === 1 ? "" : "s"}. Your first three appear on your card.`
              : "Add at least one image. Spreads, characters and covers all work.")}
        </p>
        <button
          type="button"
          onClick={addSamples}
          className="inline-flex items-center gap-1.5 text-meta font-semibold text-brand-700 transition-colors hover:text-brand-800"
        >
          <Sparkles className="size-4" />
          Use sample artwork
        </button>
      </div>

      {items.length > 0 ? (
        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
          {items.map((it, k) => (
            <li key={it.id} className="animate-pop">
              <div className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-line bg-canvas">
                <Art src={it.src} alt={it.title} position={FOCUS[it.src]} />
                {k === 0 && (
                  <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-ink shadow-sm">
                    Shown first
                  </span>
                )}
                <button
                  type="button"
                  aria-label={`Remove ${it.title || "this image"}`}
                  title="Remove"
                  onClick={() => onChange(items.filter((x) => x.id !== it.id))}
                  className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-white/95 text-ink-2 shadow-sm transition-colors hover:bg-white hover:text-red-600"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
              <textarea
                value={it.title}
                rows={1}
                onChange={(e) => {
                  const title = e.target.value.replace(/\s*\n+\s*/g, " ");
                  onChange(items.map((x) => (x.id === it.id ? { ...x, title } : x)));
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    e.currentTarget.blur();
                  }
                }}
                placeholder="Add a title"
                aria-label="Artwork title"
                maxLength={60}
                className="mt-1.5 block min-h-9 w-full resize-none rounded-lg border border-transparent bg-transparent px-2 py-[7px] text-sm font-medium leading-snug text-ink transition-colors field-sizing-content placeholder:font-normal placeholder:text-faint hover:border-line focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-100"
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 grid grid-cols-3 gap-3 opacity-80" aria-hidden>
          {[0, 1, 2].map((k) => (
            <div
              key={k}
              className="flex aspect-[4/3] items-center justify-center rounded-xl border border-dashed border-line-strong bg-canvas text-faint"
            >
              <ImagePlus className="size-6" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- previews & notes ---------- */

export function PreviewLabel({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3 flex items-center gap-2 text-meta font-semibold text-muted">
      <span className="size-1.5 rounded-full bg-brand-500" />
      {children}
    </p>
  );
}

export function AuthorPreview({
  name,
  location,
  bio,
  avatar,
  genres,
  ageGroups,
}: {
  name: string;
  location: string;
  bio: string;
  avatar: AvatarSpec;
  genres: string[];
  ageGroups: string[];
}) {
  const spec: AvatarSpec = avatar.src ? avatar : { color: avatar.color ?? swatch(name || "?") };
  const tags = [...genres, ...ageGroups];
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      <div className="h-20 bg-linear-to-br from-brand-100 via-brand-50 to-cream" />
      <div className="px-card-sm pb-5">
        <div className="-mt-9">
          <Avatar spec={spec} name={name || "?"} size={72} ring />
        </div>
        <p className="mt-2 truncate text-lead font-bold text-ink">{name.trim() || "Your name"}</p>
        <p className="mt-0.5 flex items-center gap-1 text-meta text-muted">
          Author
          {location.trim() && (
            <>
              <span aria-hidden>·</span>
              <MapPin className="size-3.5 shrink-0" />
              <span className="truncate">{location.trim()}</span>
            </>
          )}
        </p>
        <p className={cn("mt-3 line-clamp-4 text-sm leading-relaxed", bio.trim() ? "text-ink-2" : "italic text-faint")}>
          {bio.trim() || "A short bio helps illustrators get to know you and your stories."}
        </p>
        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-line pt-4">
          {tags.length ? (
            <>
              {tags.slice(0, 6).map((t) => (
                <Tag key={t}>{t}</Tag>
              ))}
              {tags.length > 6 && <Tag>+{tags.length - 6}</Tag>}
            </>
          ) : (
            <span className="text-meta text-faint">Genres and age groups appear here</span>
          )}
        </div>
      </div>
    </div>
  );
}

export function ReviewNote({ approved, role }: { approved: boolean; role: "author" | "illustrator" }) {
  return (
    <div className="mt-4 rounded-2xl border border-line bg-white p-card-sm shadow-card">
      <p className="text-sm font-semibold text-ink">{approved ? "Your profile is live" : "Reviewed before it goes live"}</p>
      <p className="mt-1.5 text-meta leading-relaxed text-muted">
        {approved
          ? "Changes appear on your public profile as soon as you save them."
          : role === "illustrator"
            ? "An admin approves new profiles before authors can find them in search. You'll get an email as soon as yours is approved."
            : "An admin approves new profiles before they're public. You'll get an email as soon as yours is approved."}
      </p>
    </div>
  );
}
