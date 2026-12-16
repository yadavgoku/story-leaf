"use client";

import { useRef, useState } from "react";
import { Check, ImageUp, LoaderCircle, Trash2 } from "lucide-react";
import { Art } from "@/components/Art";
import { ImageDrop } from "@/components/ImageDrop";
import { Button } from "@/components/ui";
import { ART_BY_SRC, ART_LIST } from "@/lib/art";
import { useDemo } from "@/lib/store";
import { cn, fileToDataUrl } from "@/lib/utils";
import { COVER_FOCUS } from "./helpers";

export interface CoverValue {
  src: string;
  position?: string;
}

const MAX_BYTES = 5 * 1024 * 1024;

/** Cover image for a new project: drag & drop upload with preview, or one of the sample artworks. */
export function CoverPicker({ value, onChange }: { value: CoverValue | null; onChange: (v: CoverValue | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pushToast = useDemo((s) => s.pushToast);
  const sample = value ? ART_BY_SRC[value.src] : undefined;

  async function replace(list: FileList | null) {
    const file = list?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      pushToast({ kind: "error", title: "That file isn't an image", body: "Please choose a PNG or JPG." });
    } else if (file.size > MAX_BYTES) {
      pushToast({ kind: "error", title: "Image too large", body: "Please choose an image under 5MB." });
    } else {
      setBusy(true);
      try {
        onChange({ src: await fileToDataUrl(file) });
      } catch {
        pushToast({ kind: "error", title: "Couldn't read that image" });
      } finally {
        setBusy(false);
      }
    }
    if (input.current) input.current.value = "";
  }

  return (
    <div className="space-y-4">
      {value ? (
        <div className="animate-fade-in">
          <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-line bg-canvas sm:aspect-[21/9]">
            <Art src={value.src} position={value.position} alt="Cover preview" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-linear-to-t from-ink/55 via-ink/15 to-transparent p-3 pt-10">
              <p className="min-w-0 truncate pb-1 text-meta font-medium text-white/90">
                {sample ? "Sample artwork" : "Your upload"}
              </p>
              <div className="flex shrink-0 gap-2">
                <Button size="sm" variant="secondary" onClick={() => input.current?.click()} disabled={busy}>
                  {busy ? <LoaderCircle className="size-4 animate-spin" /> : <ImageUp className="size-4" />}
                  Replace
                </Button>
                <Button size="sm" variant="secondary" onClick={() => onChange(null)}>
                  <Trash2 className="size-4" />
                  Remove
                </Button>
              </div>
            </div>
          </div>
          <input
            ref={input}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => replace(e.target.files)}
          />
        </div>
      ) : (
        <ImageDrop onImages={([url]) => url && onChange({ src: url })} />
      )}

      {/* Phones: a strip that scrolls sideways to the screen edge. From `sm`: all eleven in one row. */}
      <div className="-mx-5 sm:mx-0">
        <p className="mb-1.5 px-card-sm text-meta font-medium text-muted sm:mb-2 sm:px-0">or choose sample artwork</p>
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-card-sm py-1.5 sm:grid sm:grid-cols-11 sm:overflow-visible sm:px-0">
          {ART_LIST.map((a) => {
            const on = value?.src === a.src;
            return (
              <button
                key={a.src}
                type="button"
                aria-pressed={on}
                aria-label={`Use as cover: ${a.alt}`}
                title={a.alt}
                onClick={() => onChange(on ? null : { src: a.src, position: COVER_FOCUS[a.src] })}
                className={cn(
                  "relative aspect-square w-16 shrink-0 overflow-hidden rounded-lg bg-canvas ring-offset-2 transition sm:w-auto",
                  on ? "ring-2 ring-brand-600" : "ring-1 ring-line hover:ring-2 hover:ring-brand-300"
                )}
              >
                <Art src={a.src} alt="" position={COVER_FOCUS[a.src]} />
                {on && (
                  <span className="absolute inset-0 flex items-center justify-center bg-brand-900/30">
                    <span className="flex size-6 items-center justify-center rounded-full bg-brand-600 text-white shadow">
                      <Check className="size-3.5" strokeWidth={3} />
                    </span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
