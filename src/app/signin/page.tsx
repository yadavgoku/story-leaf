"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, ChevronRight } from "lucide-react";
import { Avatar } from "@/components/Art";
import { ArtPanel, AuthSplit, LabelDivider } from "@/components/auth/AuthLayout";
import { EMAIL_RE, FormAlert, PasswordInput, invalidClass } from "@/components/auth/fields";
import { Badge, Button, ButtonLink, Field, Input } from "@/components/ui";
import { ART } from "@/lib/art";
import { ADMIN, DEMO_USERS, ROLE_LABEL } from "@/lib/data";
import { displayName, findUser, useDemo, useMe } from "@/lib/store";
import type { AnyUser } from "@/lib/types";
import { cn, usePageTitle } from "@/lib/utils";

type Errors = { email?: string; password?: string; form?: ReactNode };

const firstName = (u: AnyUser) => u.name.split(" ")[0] ?? u.name;
const homeOf = (u: AnyUser) => (u.role === "admin" ? "/admin" : "/dashboard");

export default function SignInPage() {
  usePageTitle("Sign in");
  const router = useRouter();
  const authors = useDemo((s) => s.authors);
  const illustrators = useDemo((s) => s.illustrators);
  const signIn = useDemo((s) => s.signIn);
  const pushToast = useDemo((s) => s.pushToast);
  const me = useMe();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  const demoAccounts = useMemo(
    () =>
      [DEMO_USERS.author, DEMO_USERS.illustrator, DEMO_USERS.admin]
        .map((id) => findUser({ authors, illustrators }, id))
        .filter((u): u is AnyUser => !!u),
    [authors, illustrators]
  );

  // Credit the artwork on the right to the illustrator whose portfolio it comes from.
  const credit = useMemo(() => {
    for (const i of illustrators) {
      if (i.status !== "approved") continue;
      const item = i.portfolio.find((p) => p.src === ART.floatingCastle.src);
      if (item) return { illustrator: i, title: item.title };
    }
    return null;
  }, [illustrators]);

  const enter = (u: AnyUser) => {
    signIn(u.id);
    pushToast({ kind: "success", title: `Welcome back, ${firstName(u)}` });
    router.push(homeOf(u));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const em = email.trim().toLowerCase();
    if (!em) return setErrors({ email: "Enter your email address." });
    if (!EMAIL_RE.test(em)) return setErrors({ email: "Enter a valid email address, like name@example.com." });
    if (!password) return setErrors({ password: "Enter your password." });
    const match: AnyUser | undefined =
      em === ADMIN.email.toLowerCase()
        ? ADMIN
        : [...authors, ...illustrators].find((u) => u.email.toLowerCase() === em);
    if (!match)
      return setErrors({
        form: (
          <>
            No account uses <span className="font-semibold">{em}</span>. Check the spelling,{" "}
            <Link href="/signup" className="font-semibold underline underline-offset-2">
              create an account
            </Link>{" "}
            or use a demo account below.
          </>
        ),
      });
    if (match.role !== "admin" && match.status === "removed")
      return setErrors({ form: "This account was removed by an admin, so it can't sign in." });
    setErrors({});
    enter(match);
  };

  const forgot = () => {
    const em = email.trim();
    if (!EMAIL_RE.test(em)) {
      setErrors({ email: "Enter your email first and we'll send you a reset link." });
      return;
    }
    setErrors({});
    pushToast({
      kind: "email",
      title: "Password reset link sent",
      body: `If an account exists for ${em}, a link to choose a new password is on its way.`,
    });
  };

  return (
    <AuthSplit
      aside={
        <ArtPanel slides={[{ src: ART.floatingCastle.src, position: "52% 50%" }]} active={ART.floatingCastle.src}>
          <p className="max-w-[400px] text-balance text-[28px] font-bold leading-[1.15] tracking-tight">
            Pick up the story where you left off.
          </p>
          {credit && (
            <Link
              href={`/illustrators/${credit.illustrator.id}`}
              className="mt-5 inline-flex max-w-full items-center gap-2.5 rounded-full bg-white/15 py-1.5 pl-1.5 pr-4 text-meta ring-1 ring-white/25 backdrop-blur-md transition-colors hover:bg-white/25"
            >
              <Avatar spec={credit.illustrator.avatar} name={credit.illustrator.displayName} size={30} />
              <span className="truncate">
                <span className="font-semibold">{credit.title}</span>
                <span className="text-white/75"> by {credit.illustrator.displayName}</span>
              </span>
            </Link>
          )}
        </ArtPanel>
      }
    >
      <h1 className="text-title-lg font-bold leading-tight tracking-tight text-ink">Welcome back</h1>
      <p className="mt-2 text-body text-muted">Sign in to continue to your projects, messages and favourites.</p>

      {me.user && (
        <div className="mt-6 flex items-center gap-3 rounded-xl border border-brand-100 bg-brand-50/60 px-3.5 py-3">
          <Avatar spec={me.user.avatar} name={displayName(me.user)} size={36} />
          <p className="min-w-0 flex-1 text-sm leading-snug text-ink-2">
            You&apos;re signed in as <span className="font-semibold text-ink">{displayName(me.user)}</span>.
          </p>
          <ButtonLink href={homeOf(me.user)} size="sm" variant="soft">
            Continue
            <ArrowRight className="size-3.5" />
          </ButtonLink>
        </div>
      )}

      <form onSubmit={submit} noValidate className="mt-8 space-y-5">
        <Field label="Email" htmlFor="signin-email" error={errors.email}>
          <Input
            id="signin-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email || errors.form) setErrors({});
            }}
            aria-invalid={!!errors.email || undefined}
            className={cn(errors.email && invalidClass)}
          />
        </Field>
        <Field
          label="Password"
          htmlFor="signin-password"
          error={errors.password}
          aside={
            <button type="button" onClick={forgot} className="text-meta font-semibold text-brand-700 hover:text-brand-800">
              Forgot password?
            </button>
          }
        >
          <PasswordInput
            id="signin-password"
            autoComplete="current-password"
            placeholder="Your password"
            value={password}
            invalid={!!errors.password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors({});
            }}
          />
        </Field>
        {errors.form && <FormAlert>{errors.form}</FormAlert>}
        <Button type="submit" size="lg" className="w-full">
          Sign In
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted">
        New here?{" "}
        <Link href="/signup" className="font-semibold text-brand-700 hover:text-brand-800">
          Create an account
        </Link>
      </p>

      <LabelDivider className="mt-9">or try a demo account</LabelDivider>
      <ul className="mt-4 space-y-2.5">
        {demoAccounts.map((u) => {
          const current = me.userId === u.id;
          return (
            <li key={u.id}>
              <button
                type="button"
                onClick={() => enter(u)}
                className="group flex w-full items-center gap-3.5 rounded-xl border border-line bg-white px-3.5 py-3 text-left shadow-card transition-[border-color,background-color,box-shadow] hover:border-brand-200 hover:bg-brand-50/40 hover:shadow-lift"
              >
                <Avatar spec={u.avatar} name={displayName(u)} size={42} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-body font-semibold text-ink">{displayName(u)}</span>
                    {current && (
                      <Badge tone="green" className="shrink-0">
                        Signed in
                      </Badge>
                    )}
                  </span>
                  <span className="mt-0.5 block truncate text-meta text-muted">
                    {ROLE_LABEL[u.role]} · {u.email}
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-faint transition-[color,transform] group-hover:translate-x-0.5 group-hover:text-brand-700" />
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-center text-meta text-faint">Demo accounts sign in with one click, no password needed.</p>
    </AuthSplit>
  );
}
