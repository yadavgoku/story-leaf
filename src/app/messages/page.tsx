"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Art } from "@/components/Art";
import { Conversation } from "@/components/messages/Conversation";
import { lastActivity, otherPartyId, replyFor } from "@/components/messages/helpers";
import { ThreadList } from "@/components/messages/ThreadList";
import { ButtonLink, RoleGate } from "@/components/ui";
import { ART } from "@/lib/art";
import { findUser, unreadIn, useDemo, useMe } from "@/lib/store";
import { cn, getQueryParam, usePageTitle } from "@/lib/utils";

export default function MessagesPage() {
  usePageTitle("Messages");
  return (
    <RoleGate
      allow={["author", "illustrator"]}
      title="Messages are for authors and illustrators"
      text="Every conversation belongs to a book project. This is a demo, so you can switch roles in one click."
    >
      <Inbox />
    </RoleGate>
  );
}

/** True on tablet and desktop, where the list and the conversation sit side by side. */
function useTwoPane() {
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return wide;
}

/** Card height: viewport minus navbar (64px), top padding (24px) and bottom room for the demo bar (96px). */
const FRAME = "h-[calc(100dvh-184px)] min-h-[560px] rounded-2xl border border-line bg-white shadow-card";

function Inbox() {
  const { userId, role } = useMe();
  const me = userId ?? "";
  const threads = useDemo((s) => s.threads);
  const markThreadRead = useDemo((s) => s.markThreadRead);
  const twoPane = useTwoPane();

  const mine = useMemo(
    () =>
      threads
        .filter((t) => t.authorId === me || t.illustratorId === me)
        .sort((a, b) => lastActivity(b).localeCompare(lastActivity(a))),
    [threads, me]
  );

  // ?thread=<id> deep link; otherwise the most recent conversation.
  const [selected, setSelected] = useState<string | null>(() => getQueryParam("thread"));
  const [showChat, setShowChat] = useState(() => !!getQueryParam("thread"));
  const active = mine.find((t) => t.id === selected) ?? mine[0];
  const visible = twoPane || showChat;

  // On phones, opening a chat adds a history entry so the system back button returns to the list.
  const pushed = useRef(false);
  const open = useCallback(
    (id: string) => {
      setSelected(id);
      setShowChat(true);
      const url = `/messages?thread=${encodeURIComponent(id)}`;
      if (!twoPane && !pushed.current) {
        window.history.pushState(null, "", url);
        pushed.current = true;
      } else window.history.replaceState(null, "", url);
    },
    [twoPane]
  );
  const back = useCallback(() => {
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
      return;
    }
    setShowChat(false);
    window.history.replaceState(null, "", "/messages");
  }, []);

  // Follow ?thread= when it changes without a remount: a notification link clicked while already on
  // this page (Next re-renders the page on soft navigation), or back/forward.
  const lastSearch = useRef<string | null>(null);
  // Runs after every render on purpose; it only sets state when the query string has changed.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const search = window.location.search;
    if (lastSearch.current === null || search === lastSearch.current) {
      lastSearch.current = search;
      return;
    }
    lastSearch.current = search;
    const id = getQueryParam("thread");
    if (id) {
      setSelected(id);
      setShowChat(true);
    }
  });
  useEffect(() => {
    const onPop = () => {
      pushed.current = false;
      lastSearch.current = window.location.search;
      const id = getQueryParam("thread");
      setSelected(id);
      setShowChat(!!id);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Opening a conversation (and anything that arrives while it's open) marks it read.
  const activeId = active?.id;
  const unread = active ? unreadIn(active, me) : 0;
  useEffect(() => {
    if (activeId && visible && unread > 0) markThreadRead(activeId);
  }, [activeId, visible, unread, markThreadRead]);

  /* ---------- the other person "replies" (demo only) ---------- */
  const [typing, setTyping] = useState<Record<string, boolean>>({});
  const timers = useRef<Record<string, number[]>>({});
  const simulateReply = useCallback((threadId: string, withImages: boolean, text: string) => {
    const s = useDemo.getState();
    const t = s.threads.find((x) => x.id === threadId);
    if (!t || !s.userId) return;
    const otherId = otherPartyId(t, s.userId);
    const other = findUser(s, otherId);
    if (!other || other.role === "admin") return;
    (timers.current[threadId] ?? []).forEach((x) => window.clearTimeout(x));
    setTyping((m) => ({ ...m, [threadId]: false }));
    const reply = replyFor(other.role, withImages, t.messages.length, text);
    timers.current[threadId] = [
      window.setTimeout(() => setTyping((m) => ({ ...m, [threadId]: true })), 1200),
      window.setTimeout(() => {
        setTyping((m) => ({ ...m, [threadId]: false }));
        useDemo.getState().sendMessage(threadId, reply, [], { senderId: otherId, silent: true });
      }, 3300),
    ];
  }, []);

  if (!active) {
    const author = role === "author";
    return (
      <div className="page pb-24 pt-6">
        <div className={cn(FRAME, "flex overflow-hidden")}>
          <ThreadList
            className="hidden md:flex md:w-[300px] md:shrink-0 md:border-r md:border-line lg:w-[340px] 2xl:w-[400px]"
            threads={[]}
            activeVisible={false}
            me={me}
            role={role}
            typing={typing}
            onOpen={open}
          />
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Phones don't show the list column, so the page keeps its title here */}
            <div className="flex h-[76px] shrink-0 items-center border-b border-line px-card-sm md:hidden">
              <h1 className="text-xl font-bold tracking-tight text-ink">Messages</h1>
            </div>
            <div className="flex flex-1 animate-fade-in flex-col items-center justify-center px-card py-10 text-center">
              <div className="relative h-36 w-56 overflow-hidden rounded-3xl bg-canvas shadow-lift sm:h-44 sm:w-72">
                <Art src={ART.foxReading.src} position="50% 45%" eager />
              </div>
              <h2 className="mt-7 text-xl font-bold tracking-tight text-ink">No conversations yet</h2>
              <p className="mt-2 max-w-sm text-balance text-body leading-relaxed text-muted">
                {author
                  ? "Invite an illustrator to one of your projects, or wait for applications. Every conversation about a project lives here."
                  : "Apply to a project or accept an invitation, and your conversation with the author appears here."}
              </p>
              <ButtonLink href={author ? "/illustrators" : "/projects"} className="mt-6">
                {author ? "Find Illustrators" : "Browse Projects"}
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page pb-24 pt-6">
      <div className={cn(FRAME, "flex overflow-hidden")}>
        <ThreadList
          className={cn("w-full md:w-[300px] md:shrink-0 md:border-r md:border-line lg:w-[340px] 2xl:w-[400px]", showChat ? "hidden md:flex" : "flex")}
          threads={mine}
          activeId={active.id}
          activeVisible={visible}
          me={me}
          role={role}
          typing={typing}
          onOpen={open}
        />
        {/* Mounted only when on screen, so it always opens at the newest message. */}
        {visible && (
          <Conversation
            key={active.id}
            className={cn("min-w-0 flex-1", showChat ? "flex" : "hidden md:flex")}
            thread={active}
            me={me}
            typing={!!typing[active.id]}
            onBack={back}
            onSent={simulateReply}
          />
        )}
      </div>
    </div>
  );
}
