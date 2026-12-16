"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, Check, ImagePlus, Send } from "lucide-react";
import { Art } from "@/components/Art";
import { Button, Field, Input, Modal, Textarea } from "@/components/ui";
import { useDemo } from "@/lib/store";
import type { Author, Illustrator, Project } from "@/lib/types";
import { budgetLabel, cn, shortDate } from "@/lib/utils";
import { COVER_FOCUS, firstName } from "./helpers";

const MAX = 1000;
const MAX_SAMPLES = 3;

function draftMessage(project: Project, authorFirst: string, illustrator: Illustrator) {
  const styles = illustrator.styles.slice(0, 2).map((s) => s.toLowerCase());
  const how = styles.length
    ? `I work in a ${styles.join(" and ")} style, which I think would suit the mood you describe`
    : "I think my style would suit the mood you describe";
  return `Hi ${authorFirst}, I'd love to illustrate “${project.title}”. ${how}. I've attached a few pieces from my portfolio, and I'm happy to sketch a test spread before we agree on anything.`;
}

/** Illustrator applies to a project: message, quote and up to three portfolio samples. */
export function ApplyModal({
  project,
  author,
  illustrator,
  onClose,
}: {
  project: Project;
  author?: Author;
  illustrator: Illustrator;
  onClose: () => void;
}) {
  const apply = useDemo((s) => s.applyToProject);
  const authorFirst = author ? firstName(author.name) : "the author";
  const [message, setMessage] = useState(() => draftMessage(project, authorFirst, illustrator));
  const [quote, setQuote] = useState("");
  const [samples, setSamples] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);

  const amount = Number(quote);
  const errors = useMemo(() => {
    const e: { message?: string; quote?: string } = {};
    const m = message.trim();
    if (!m) e.message = `Write a short message to ${authorFirst}.`;
    else if (m.length < 20) e.message = "Add a little more (20 characters or more).";
    if (!quote.trim()) e.quote = "Enter your price for the whole project.";
    else if (!Number.isFinite(amount) || amount <= 0) e.quote = "Enter a number, for example 1500.";
    else if (amount > 100_000) e.quote = "That looks too high. Please check the number.";
    return e;
  }, [message, quote, amount, authorFirst]);

  const placeholder = String(Math.round((project.budgetMin + project.budgetMax) / 2 / 100) * 100);
  const overBudget = !errors.quote && amount > project.budgetMax;

  const toggle = (src: string) =>
    setSamples((cur) =>
      cur.includes(src) ? cur.filter((s) => s !== src) : cur.length >= MAX_SAMPLES ? cur : [...cur, src]
    );

  function submit(e?: FormEvent) {
    e?.preventDefault();
    setSubmitted(true);
    if (errors.message || errors.quote) return;
    apply({ projectId: project.id, message: message.trim(), quote: Math.round(amount), samples });
    onClose();
  }

  // Portalled to <body>: the sidebar is `position: sticky`, which would trap the overlay under the navbar.
  return createPortal(
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Apply to Project"
      description={`${author?.name ?? "The author"} gets an email and can reply in Messages.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="apply-form">
            <Send className="size-4" />
            Submit Application
          </Button>
        </>
      }
    >
      <form id="apply-form" onSubmit={submit} noValidate className="space-y-6">
        <div className="flex items-center gap-3.5 rounded-2xl border border-line bg-canvas/60 p-3">
          <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-canvas">
            <Art src={project.cover} position={project.coverPosition} alt="" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-body font-semibold text-ink">{project.title}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-meta text-muted">
              <span className="font-semibold text-ink-2">{budgetLabel(project.budgetMin, project.budgetMax)}</span>
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="size-3.5" />
                Due {shortDate(project.deadline)}
              </span>
              <span>{project.pages} pages</span>
            </p>
          </div>
        </div>

        <Field
          label={`Message to ${authorFirst}`}
          required
          htmlFor="apply-message"
          aside={`${message.length}/${MAX}`}
          error={submitted ? errors.message : undefined}
          hint="We started a draft for you, so make it your own."
        >
          <Textarea
            id="apply-message"
            rows={5}
            maxLength={MAX}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="min-h-32"
          />
        </Field>

        <Field
          label="Your quote"
          required
          htmlFor="apply-quote"
          error={submitted ? errors.quote : undefined}
          hint={
            overBudget ? (
              <span className="text-amber-700">
                That&apos;s above {authorFirst}&apos;s budget of {budgetLabel(project.budgetMin, project.budgetMax)}. You
                can still send it.
              </span>
            ) : (
              `${authorFirst}'s budget: ${budgetLabel(project.budgetMin, project.budgetMax)} for ${project.pages} pages. Quote for the whole project, in US dollars.`
            )
          }
        >
          <div className="relative sm:max-w-60">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-body font-semibold text-muted">
              $
            </span>
            <Input
              id="apply-quote"
              type="number"
              inputMode="numeric"
              min={1}
              step={50}
              placeholder={placeholder}
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              className={cn(
                "pl-8 font-semibold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none",
                submitted && errors.quote && "border-red-300 focus:border-red-400 focus:ring-red-100"
              )}
            />
          </div>
        </Field>

        <Field
          label="Samples from your portfolio"
          aside={`${samples.length}/${MAX_SAMPLES} selected`}
          hint={illustrator.portfolio.length ? "Choose up to three pieces that feel closest to this story." : undefined}
        >
          {illustrator.portfolio.length ? (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {illustrator.portfolio.map((pf) => {
                const on = samples.includes(pf.src);
                const full = !on && samples.length >= MAX_SAMPLES;
                return (
                  <button
                    key={pf.id}
                    type="button"
                    aria-pressed={on}
                    aria-label={`${on ? "Remove" : "Attach"} “${pf.title}”`}
                    title={pf.title}
                    disabled={full}
                    onClick={() => toggle(pf.src)}
                    className={cn(
                      "group/s relative aspect-[4/3] overflow-hidden rounded-xl bg-canvas ring-offset-2 transition",
                      on ? "ring-2 ring-brand-600" : "ring-1 ring-line hover:ring-2 hover:ring-brand-300",
                      full && "cursor-not-allowed opacity-40 hover:ring-1 hover:ring-line"
                    )}
                  >
                    <Art
                      src={pf.src}
                      alt={pf.title}
                      position={COVER_FOCUS[pf.src]}
                      className="transition duration-300 group-hover/s:scale-[1.04]"
                    />
                    <span
                      className={cn(
                        "absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full border-2 transition",
                        on ? "border-brand-600 bg-brand-600 text-white" : "border-white/90 bg-black/15 text-transparent"
                      )}
                    >
                      <Check className="size-3.5" strokeWidth={3} />
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-line-strong p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted">Your portfolio is empty. Add a few pieces so authors can see your style.</p>
              <Link
                href="/profile"
                className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"
              >
                <ImagePlus className="size-4" />
                Add portfolio images
              </Link>
            </div>
          )}
        </Field>
      </form>
    </Modal>,
    document.body
  );
}
