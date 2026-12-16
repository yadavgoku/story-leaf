"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Palette, PenLine, type LucideIcon } from "lucide-react";
import { Art, Avatar } from "@/components/Art";
import { ArtPanel, AuthSplit } from "@/components/auth/AuthLayout";
import { Checkbox, EMAIL_RE, PasswordInput, Requirement, invalidClass } from "@/components/auth/fields";
import { Button, Field, Input } from "@/components/ui";
import { ART } from "@/lib/art";
import { ADMIN } from "@/lib/data";
import { displayName, useDemo, useMe } from "@/lib/store";
import type { AvatarSpec } from "@/lib/types";
import { cn, getQueryParam, usePageTitle } from "@/lib/utils";

type NewRole = "author" | "illustrator";
type FieldKey = "name" | "email" | "password" | "terms";

const parseRole = (r: string | null): NewRole | null => (r === "author" || r === "illustrator" ? r : null);

const ROLES: Record<
  NewRole,
  {
    icon: LucideIcon;
    art: string;
    cardPosition: string;
    panelPosition: string;
    chip: AvatarSpec;
    title: string;
    text: string;
    label: string;
    panelTitle: string;
    points: string[];
  }
> = {
  author: {
    icon: PenLine,
    art: ART.bookStack.src,
    cardPosition: "50% 38%",
    panelPosition: "50% 20%",
    chip: { src: ART.bookStack.src, fx: 0.5, fy: 0.5, zoom: 1.5 },
    title: "I'm writing a book",
    text: "Post projects and find the right illustrator.",
    label: "an author",
    panelTitle: "Find the illustrator who sees your story the way you do.",
    points: [
      "Post a project with your budget and deadline",
      "Search illustrators by style, availability and price",
      "Chat and share sketches in one place",
    ],
  },
  illustrator: {
    icon: Palette,
    art: ART.autumnFox.src,
    cardPosition: "0% 50%",
    panelPosition: "50% 50%",
    chip: { src: ART.autumnFox.src, fx: 0.49, fy: 0.3, zoom: 2.3 },
    title: "I'm an illustrator",
    text: "Show your portfolio and apply to book projects.",
    label: "an illustrator",
    panelTitle: "Get your portfolio in front of authors with books to make.",
    points: [
      "Show your style tags, rates and availability",
      "Browse book projects and apply",
      "Accept invitations from authors",
    ],
  },
};

const NEUTRAL = { src: ART.foxReading.src, position: "52% 50%" };

export default function SignUpPage() {
  usePageTitle("Create your account");
  const router = useRouter();
  const authors = useDemo((s) => s.authors);
  const illustrators = useDemo((s) => s.illustrators);
  const signUp = useDemo((s) => s.signUp);
  const pushToast = useDemo((s) => s.pushToast);
  const me = useMe();

  const [role, setRole] = useState<NewRole | null>(() => parseRole(getQueryParam("role")));
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [terms, setTerms] = useState(false);
  const [tried, setTried] = useState(false);

  const taken = useMemo(
    () => new Set([ADMIN.email, ...authors.map((a) => a.email), ...illustrators.map((i) => i.email)].map((e) => e.toLowerCase())),
    [authors, illustrators]
  );

  const errors = useMemo(() => {
    const e: Partial<Record<FieldKey, ReactNode>> = {};
    const em = email.trim().toLowerCase();
    if (name.trim().length < 2) e.name = "Enter your full name.";
    if (!em) e.email = "Enter your email address.";
    else if (!EMAIL_RE.test(em)) e.email = "Enter a valid email address, like name@example.com.";
    else if (taken.has(em))
      e.email = (
        <>
          An account with this email already exists.{" "}
          <Link href="/signin" className="font-semibold underline underline-offset-2">
            Sign in instead
          </Link>
        </>
      );
    if (password.length < 8) e.password = "Use at least 8 characters.";
    if (!terms) e.terms = "Please accept the terms to continue.";
    return e;
  }, [name, email, password, terms, taken]);
  const shown = tried ? errors : {};

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    setTried(true);
    if (!role || Object.keys(errors).length) return;
    signUp({ role, name: name.trim().replace(/\s+/g, " "), email: email.trim().toLowerCase() });
    pushToast({ kind: "success", title: "Account created", body: "Next, set up your profile." });
    router.push("/onboarding");
  };

  const r = role ? ROLES[role] : null;

  return (
    <AuthSplit
      aside={
        <ArtPanel
          slides={[
            NEUTRAL,
            { src: ROLES.author.art, position: ROLES.author.panelPosition },
            { src: ROLES.illustrator.art, position: ROLES.illustrator.panelPosition },
          ]}
          active={r ? r.art : NEUTRAL.src}
        >
          {r ? (
            <div key={role} className="animate-fade-up">
              <p className="max-w-[440px] text-balance text-[26px] font-bold leading-[1.15] tracking-tight">{r.panelTitle}</p>
              <ul className="mt-5 space-y-2.5">
                {r.points.map((p) => (
                  <li key={p} className="flex items-center gap-2.5 text-body text-white/90">
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-white/20 ring-1 ring-white/30 backdrop-blur">
                      <Check className="size-3" strokeWidth={3} />
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="animate-fade-up">
              <p className="max-w-[420px] text-[28px] font-bold leading-[1.15] tracking-tight">Bring stories to life together.</p>
              <p className="mt-2 text-body text-white/85">Join as an author or as an illustrator.</p>
            </div>
          )}
        </ArtPanel>
      }
    >
      <StepMeter step={step} />

      {step === 1 ? (
        <div key="step-1" className="animate-fade-up">
          <h1 className="mt-5 text-title-lg font-bold leading-tight tracking-tight text-ink">
            Create your account
          </h1>
          <p className="mt-2 text-body text-muted">First, tell us how you&apos;ll use the platform.</p>

          <div role="radiogroup" aria-label="I'm joining as" className="mt-7 grid grid-cols-2 gap-3 sm:gap-4">
            {(Object.keys(ROLES) as NewRole[]).map((key) => (
              <RoleCard key={key} role={key} selected={role === key} onSelect={() => setRole(key)} />
            ))}
          </div>

          <Button size="lg" className="mt-7 w-full" disabled={!role} onClick={() => setStep(2)}>
            Continue
            <ArrowRight className="size-[18px]" />
          </Button>
          <p className="mt-5 text-center text-sm text-muted">
            Already have an account?{" "}
            <Link href="/signin" className="font-semibold text-brand-700 hover:text-brand-800">
              Sign in
            </Link>
          </p>
        </div>
      ) : (
        r && (
          <div key="step-2" className="animate-fade-up">
            <h1 className="mt-5 text-title-lg font-bold leading-tight tracking-tight text-ink">
              Create your {role} account
            </h1>
            <p className="mt-2 text-body text-muted">
              Next you&apos;ll set up your profile. It goes public once an admin approves it.
            </p>

            <div className="mt-6 flex items-center gap-3 rounded-2xl border border-line bg-white p-2 pr-3 shadow-card">
              <Avatar spec={r.chip} name={r.title} size={44} />
              <p className="min-w-0 flex-1 text-sm text-ink-2">
                Signing up as <span className="font-semibold text-ink">{r.label}</span>
              </p>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex h-8 items-center gap-1 rounded-full px-3 text-meta font-semibold text-brand-700 transition-colors hover:bg-brand-50"
              >
                <ArrowLeft className="size-3.5" />
                Change
              </button>
            </div>

            {me.user && (
              <p className="mt-4 text-meta leading-snug text-muted">
                You&apos;re signed in as {displayName(me.user)}. Creating a new account signs you in as the new user.
              </p>
            )}

            <form onSubmit={submit} noValidate className="mt-6 space-y-5">
              <Field
                label="Full name"
                htmlFor="signup-name"
                error={shown.name}
                hint={role === "illustrator" ? "You can add a public or studio name in the next step." : undefined}
              >
                <Input
                  id="signup-name"
                  autoComplete="name"
                  placeholder={role === "illustrator" ? "e.g. Maya Patel" : "e.g. Emma Clarke"}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-invalid={!!shown.name || undefined}
                  className={cn(shown.name && invalidClass)}
                  autoFocus
                />
              </Field>
              <Field label="Email" htmlFor="signup-email" error={shown.email}>
                <Input
                  id="signup-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={!!shown.email || undefined}
                  className={cn(shown.email && invalidClass)}
                />
              </Field>
              <Field label="Password" htmlFor="signup-password" error={shown.password}>
                <PasswordInput
                  id="signup-password"
                  autoComplete="new-password"
                  placeholder="Create a password"
                  value={password}
                  invalid={!!shown.password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
              {!shown.password && (
                <div className="-mt-3">
                  <Requirement met={password.length >= 8}>At least 8 characters</Requirement>
                </div>
              )}
              <div>
                <Checkbox checked={terms} onChange={setTerms} invalid={!!shown.terms}>
                  I agree to the <span className="font-semibold text-ink">Terms of Service</span> and the{" "}
                  <span className="font-semibold text-ink">community guidelines</span>, and I&apos;m happy to get emails
                  about my account.
                </Checkbox>
                {shown.terms && <p className="ml-8 mt-1.5 text-meta text-red-600">{shown.terms}</p>}
              </div>
              <Button type="submit" size="lg" className="w-full">
                Create Account
              </Button>
            </form>
            <p className="mt-5 text-center text-sm text-muted">
              Already have an account?{" "}
              <Link href="/signin" className="font-semibold text-brand-700 hover:text-brand-800">
                Sign in
              </Link>
            </p>
          </div>
        )
      )}
    </AuthSplit>
  );
}

function StepMeter({ step }: { step: 1 | 2 }) {
  return (
    <div className="flex items-center gap-3" aria-label={`Step ${step} of 2`}>
      <div className="flex gap-1.5" aria-hidden>
        {[1, 2].map((n) => (
          <span
            key={n}
            className={cn("h-1.5 w-9 rounded-full transition-colors duration-300", n <= step ? "bg-brand-600" : "bg-line")}
          />
        ))}
      </div>
      <span className="text-meta font-semibold text-muted">Step {step} of 2</span>
    </div>
  );
}

function RoleCard({ role, selected, onSelect }: { role: NewRole; selected: boolean; onSelect: () => void }) {
  const r = ROLES[role];
  const Icon = r.icon;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border bg-white text-left shadow-card transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-lift",
        selected ? "border-brand-600 ring-4 ring-brand-100" : "border-line hover:border-line-strong"
      )}
    >
      <div className="relative aspect-[5/4] overflow-hidden bg-canvas">
        <Art src={r.art} position={r.cardPosition} eager className="transition duration-500 ease-out group-hover:scale-[1.04]" />
        <span
          className={cn(
            "absolute right-2.5 top-2.5 flex size-6 items-center justify-center rounded-full border-2 shadow-sm transition-colors",
            selected ? "border-white bg-brand-600 text-white" : "border-white bg-white/80 backdrop-blur"
          )}
        >
          {selected && <Check className="size-3.5" strokeWidth={3} />}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <span
          className={cn(
            "mb-2 flex size-8 items-center justify-center rounded-full transition-colors",
            selected ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-700"
          )}
        >
          <Icon className="size-4" />
        </span>
        <span className="text-body font-bold leading-snug text-ink">{r.title}</span>
        <span className="mt-1 text-meta leading-snug text-muted">{r.text}</span>
      </div>
    </button>
  );
}
