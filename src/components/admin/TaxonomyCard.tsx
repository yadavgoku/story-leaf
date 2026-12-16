"use client";

import { useCallback, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Check, ChevronDown, ChevronUp, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button, IconButton, Input, Modal } from "@/components/ui";
import { useDemo } from "@/lib/store";
import type { TaxonomyList } from "@/lib/types";
import { cn } from "@/lib/utils";

const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

function usageText(u: { projects: number; illustrators: number }) {
  const parts = [
    u.projects > 0 && plural(u.projects, "project"),
    u.illustrators > 0 && plural(u.illustrators, "illustrator"),
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : "Not used yet";
}

const iconBtn =
  "size-8 text-muted hover:bg-canvas hover:text-ink disabled:pointer-events-none disabled:opacity-30 [&_svg]:size-4";

export function TaxonomyCard({
  list,
  title,
  noun,
  description,
  icon,
}: {
  list: TaxonomyList;
  title: string;
  /** Singular, lower case: "style", "genre", "age group" */
  noun: string;
  description: string;
  icon: ReactNode;
}) {
  const items = useDemo((s) => s.taxonomy[list]);
  const projects = useDemo((s) => s.projects);
  const illustrators = useDemo((s) => s.illustrators);
  const addItem = useDemo((s) => s.addTaxonomyItem);
  const renameItem = useDemo((s) => s.renameTaxonomyItem);
  const removeItem = useDemo((s) => s.removeTaxonomyItem);
  const moveItem = useDemo((s) => s.moveTaxonomyItem);
  const pushToast = useDemo((s) => s.pushToast);

  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [newValue, setNewValue] = useState("");
  const [confirm, setConfirm] = useState<string | null>(null);
  const addInput = useRef<HTMLInputElement>(null);
  const closeConfirm = useCallback(() => setConfirm(null), []);

  const usage = useMemo(() => {
    const projectValue = (p: (typeof projects)[number]) =>
      list === "styles" ? p.style : list === "genres" ? p.genre : p.ageGroup;
    const illValues = (i: (typeof illustrators)[number]) =>
      list === "styles" ? i.styles : list === "genres" ? i.genres : i.ageGroups;
    return new Map(
      items.map((v) => [
        v,
        {
          projects: projects.filter((p) => projectValue(p) === v).length,
          illustrators: illustrators.filter((i) => illValues(i).includes(v)).length,
        },
      ])
    );
  }, [items, projects, illustrators, list]);
  const usageOf = (v: string) => usage.get(v) ?? { projects: 0, illustrators: 0 };
  const isDuplicate = (v: string, except?: string) =>
    items.some((x) => x !== except && x.toLowerCase() === v.toLowerCase());

  const startEdit = (v: string) => {
    setEditing(v);
    setDraft(v);
  };
  const cancelEdit = () => setEditing(null);
  const saveEdit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!editing) return;
    const to = draft.trim();
    if (!to || to === editing) return cancelEdit();
    if (isDuplicate(to, editing)) {
      pushToast({ kind: "error", title: `“${to}” is already in the list` });
      return;
    }
    const u = usageOf(editing);
    renameItem(list, editing, to);
    pushToast({
      kind: "success",
      title: `Renamed “${editing}” to “${to}”`,
      body:
        u.projects + u.illustrators > 0
          ? `Updated on ${usageText(u).replace(" · ", " and ")}.`
          : "Forms and filters show the new name.",
    });
    setEditing(null);
  };

  const move = (v: string, dir: -1 | 1) => {
    moveItem(list, v, dir);
    pushToast({ kind: "success", title: `Moved “${v}” ${dir < 0 ? "up" : "down"}`, body: "Forms and filters use this order." });
  };

  const remove = (v: string) => {
    const u = usageOf(v);
    removeItem(list, v);
    setConfirm(null);
    pushToast({
      kind: "success",
      title: `Deleted “${v}”`,
      body: u.projects + u.illustrators > 0 ? "Existing projects and profiles keep it." : "It's no longer offered in forms or filters.",
    });
  };
  const askRemove = (v: string) => {
    const u = usageOf(v);
    if (u.projects + u.illustrators > 0) setConfirm(v);
    else remove(v);
  };

  const add = (e: FormEvent) => {
    e.preventDefault();
    const v = newValue.trim();
    if (!v) return addInput.current?.focus();
    if (isDuplicate(v)) {
      pushToast({ kind: "info", title: `“${v}” is already in the list` });
      return;
    }
    addItem(list, v);
    setNewValue("");
    pushToast({ kind: "success", title: `Added “${v}”`, body: `It's now offered as a ${noun} in forms and filters.` });
  };

  return (
    <section className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      <div className="flex items-start gap-3.5 px-card-sm pb-4 pt-5 sm:px-6">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 [&_svg]:size-5">
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-ink">{title}</h2>
            <span className="rounded-full bg-sand px-2 py-0.5 text-xs font-semibold tabular-nums text-ink-2">
              {items.length}
            </span>
          </div>
          <p className="mt-0.5 text-meta leading-snug text-muted">{description}</p>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="border-t border-line px-card py-8 text-center text-sm text-muted">
          No {noun}s yet. Add the first one below.
        </p>
      ) : (
        <ol className="divide-y divide-line border-t border-line">
          {items.map((v, i) => {
            const u = usageOf(v);
            const isEditing = editing === v;
            return (
              <li
                key={v}
                className={cn(
                  "group flex items-center gap-3 py-2.5 pl-5 pr-3 transition-colors sm:pl-6",
                  isEditing ? "bg-brand-50/40" : "hover:bg-canvas/60"
                )}
              >
                <span className="w-4 shrink-0 text-right text-xs font-medium tabular-nums text-faint">{i + 1}</span>
                {isEditing ? (
                  <form onSubmit={saveEdit} className="flex min-w-0 flex-1 items-center gap-1.5">
                    <Input
                      autoFocus
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onFocus={(e) => e.currentTarget.select()}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          e.preventDefault();
                          cancelEdit();
                        }
                      }}
                      aria-label={`New name for ${v}`}
                      maxLength={40}
                      className="h-9 min-w-0 flex-1 text-sm"
                    />
                    <IconButton type="submit" label="Save" className={cn(iconBtn, "text-brand-700 hover:bg-brand-50 hover:text-brand-800")}>
                      <Check strokeWidth={2.5} />
                    </IconButton>
                    <IconButton label="Cancel" onClick={cancelEdit} className={iconBtn}>
                      <X />
                    </IconButton>
                  </form>
                ) : (
                  <>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{v}</p>
                      <p className={cn("mt-0.5 text-xs", u.projects + u.illustrators ? "text-muted" : "text-faint")}>
                        {usageText(u)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center">
                      <IconButton label={`Move ${v} up`} disabled={i === 0} onClick={() => move(v, -1)} className={iconBtn}>
                        <ChevronUp />
                      </IconButton>
                      <IconButton
                        label={`Move ${v} down`}
                        disabled={i === items.length - 1}
                        onClick={() => move(v, 1)}
                        className={iconBtn}
                      >
                        <ChevronDown />
                      </IconButton>
                      <IconButton label={`Rename ${v}`} onClick={() => startEdit(v)} className={iconBtn}>
                        <Pencil />
                      </IconButton>
                      <IconButton
                        label={`Delete ${v}`}
                        onClick={() => askRemove(v)}
                        className={cn(iconBtn, "hover:bg-red-50 hover:text-red-600")}
                      >
                        <Trash2 />
                      </IconButton>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ol>
      )}

      <form onSubmit={add} className="mt-auto flex items-center gap-2 border-t border-line bg-canvas/50 px-card-sm py-4 sm:px-6">
        <Input
          ref={addInput}
          value={newValue}
          onChange={(e) => setNewValue(e.target.value)}
          placeholder={`Add ${/^[aeiou]/i.test(noun) ? "an" : "a"} ${noun}…`}
          aria-label={`New ${noun}`}
          maxLength={40}
          className="h-10 min-w-0 flex-1 text-sm"
        />
        <Button type="submit" size="sm" variant={newValue.trim() ? "primary" : "secondary"} className="h-10 px-4">
          <Plus className="size-4" /> Add
        </Button>
      </form>

      <Modal
        open={confirm !== null}
        onClose={closeConfirm}
        size="sm"
        title={confirm ? `Delete “${confirm}”?` : ""}
        description={confirm ? `It's used by ${usageText(usageOf(confirm)).replace(" · ", " and ")}.` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={closeConfirm}>
              Cancel
            </Button>
            <Button className="bg-red-600 text-white hover:bg-red-700" onClick={() => confirm && remove(confirm)}>
              <Trash2 className="size-4" /> Delete
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-ink-2">
          Existing projects and profiles keep the value, but it won&apos;t be offered in sign-up forms, project forms or
          search filters any more.
        </p>
      </Modal>
    </section>
  );
}
