"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { LoaderCircle, Paperclip, Send, X } from "lucide-react";
import { IconButton } from "@/components/ui";
import { cn } from "@/lib/utils";

/**
 * Message box from the design reference: paperclip + "Type a message..." in a rounded field,
 * and a square brand-coloured send button. Enter sends, Shift+Enter adds a new line.
 */
export function Composer({
  pending,
  busy,
  onRemove,
  onFiles,
  onSend,
  disabled,
}: {
  pending: string[];
  busy: boolean;
  onRemove: (index: number) => void;
  onFiles: (files: File[]) => void;
  /** Returns true when the message was sent */
  onSend: (text: string) => boolean;
  disabled?: boolean;
}) {
  const [text, setText] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // Grow with the text, up to about five lines.
  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [text]);

  const submit = () => {
    if (disabled) return;
    if (onSend(text)) setText("");
    area.current?.focus();
  };

  return (
    <div className="shrink-0 border-t border-line bg-white px-3 pb-3 pt-3 sm:px-5 sm:pb-4">
      {(pending.length > 0 || busy) && (
        <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto pt-1.5" aria-label="Images to send">
          {pending.map((src, i) => (
            <div key={`${i}-${src.slice(-24)}`} className="relative shrink-0 animate-pop">
              <div className="relative size-16 overflow-hidden rounded-xl border border-line bg-canvas">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`Attachment ${i + 1}`} className="absolute inset-0 size-full object-cover" />
              </div>
              <button
                type="button"
                aria-label={`Remove image ${i + 1}`}
                onClick={() => onRemove(i)}
                className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-ink text-white ring-2 ring-white transition-colors hover:bg-ink-2"
              >
                <X className="size-3" strokeWidth={3} />
              </button>
            </div>
          ))}
          {busy && (
            <div className="flex size-16 shrink-0 items-center justify-center rounded-xl border border-dashed border-line-strong text-muted">
              <LoaderCircle className="size-5 animate-spin" />
            </div>
          )}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex items-end gap-2.5 sm:gap-3"
      >
        <div className="flex min-w-0 flex-1 items-end rounded-xl border border-line bg-white shadow-[0_1px_2px_rgb(16_24_40/0.04)] transition-[border-color,box-shadow] focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100">
          <IconButton
            label="Attach images"
            onClick={() => fileInput.current?.click()}
            className="m-1 size-10 rounded-lg text-muted hover:text-ink"
          >
            <Paperclip className="size-5" />
          </IconButton>
          <textarea
            ref={area}
            rows={1}
            value={text}
            disabled={disabled}
            aria-label="Message"
            placeholder="Type a message..."
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
            onPaste={(e) => {
              const files = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith("image/"));
              if (files.length) {
                e.preventDefault();
                onFiles(files);
              }
            }}
            className="block max-h-36 min-h-[46px] w-full min-w-0 flex-1 resize-none bg-transparent py-[11px] pr-4 text-body leading-6 text-ink outline-none placeholder:text-faint"
          />
        </div>
        <button
          type="submit"
          aria-label="Send message"
          title="Send (Enter)"
          className={cn(
            "flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-[0_1px_2px_rgb(16_24_40/0.12)] transition-[background-color,transform] hover:bg-brand-700 active:scale-95",
            disabled && "pointer-events-none opacity-50"
          )}
        >
          <Send className="size-5 -translate-x-px translate-y-px" />
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          multiple
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            if (files.length) onFiles(files);
          }}
        />
      </form>
    </div>
  );
}
