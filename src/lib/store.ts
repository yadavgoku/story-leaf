"use client";

/**
 * Demo state: everything the buttons do, kept in the browser (localStorage).
 *
 * RULE for components (zustand v5 + React 19): select stable slices only, e.g.
 *   const projects = useDemo((s) => s.projects);
 *   const mine = useMemo(() => projects.filter(...), [projects]);
 * Never return a freshly built array/object from a selector – it re-renders forever.
 */

import { useMemo } from "react";
import { create } from "zustand";
import { APP_NAME } from "@/lib/brand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { ART } from "./art";
import { ADMIN, DEFAULT_EMAIL_PREFS, DEMO_USERS, createSeed, type Seed } from "./data";
import type {
  AdminEvent,
  AnyUser,
  Application,
  ApplicationStatus,
  Author,
  EmailPrefs,
  Favourites,
  Illustrator,
  Invitation,
  InvitationStatus,
  ModStatus,
  Notification,
  NotificationType,
  Project,
  Role,
  TaxonomyList,
  Thread,
  Toast,
} from "./types";
import { initials, money, nowIso, swatch, uid } from "./utils";

const safeStorage: StateStorage = {
  getItem: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  setItem: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* storage full or blocked: the demo keeps working in memory */
    }
  },
  removeItem: (k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      /* ignore */
    }
  },
};

export type NewProject = Pick<
  Project,
  "title" | "concept" | "ageGroup" | "style" | "genre" | "budgetMin" | "budgetMax" | "deadline" | "pages" | "cover"
> & { coverPosition?: string };

type EmailKind = "applications" | "invitations" | "messages";

export interface DemoState extends Seed {
  toasts: Toast[];

  /* session */
  setRole: (role: Role) => void;
  signIn: (userId: string) => void;
  signOut: () => void;
  /** Creates a new (pending) author or illustrator and signs in as them. Returns the new id. */
  signUp: (input: { role: "author" | "illustrator"; name: string; email: string }) => string;

  /* profiles */
  updateAuthor: (id: string, patch: Partial<Author>) => void;
  updateIllustrator: (id: string, patch: Partial<Illustrator>) => void;
  addPortfolioItems: (illustratorId: string, items: { src: string; title: string }[]) => void;
  removePortfolioItem: (illustratorId: string, itemId: string) => void;
  movePortfolioItem: (illustratorId: string, itemId: string, dir: -1 | 1) => void;

  /* projects */
  /** Posts a project for the signed-in author. New projects wait for admin approval. Returns the id. */
  postProject: (input: NewProject) => string;
  updateProject: (id: string, patch: Partial<Project>) => void;
  toggleFavourite: (kind: keyof Favourites, id: string) => void;

  /* applications & invitations */
  /** Signed-in illustrator applies. Opens/continues the project conversation. Returns application id. */
  applyToProject: (input: { projectId: string; message: string; quote: number; samples: string[] }) => string;
  setApplicationStatus: (applicationId: string, status: ApplicationStatus) => void;
  /** Signed-in author invites an illustrator to one of their projects. Returns invitation id. */
  inviteIllustrator: (input: { projectId: string; illustratorId: string; message: string }) => string;
  respondToInvitation: (invitationId: string, status: Exclude<InvitationStatus, "pending">) => void;

  /* messages */
  /** Finds or creates the conversation for project + illustrator. Returns thread id. */
  ensureThread: (projectId: string, illustratorId: string) => string;
  sendMessage: (
    threadId: string,
    text: string,
    images?: string[],
    opts?: { senderId?: string; silent?: boolean; system?: boolean }
  ) => void;
  markThreadRead: (threadId: string) => void;

  /* notifications */
  markNotificationsRead: (ids?: string[]) => void;
  setEmailPrefs: (patch: Partial<EmailPrefs>) => void;

  /* admin */
  moderate: (kind: "project" | "illustrator" | "author", id: string, status: ModStatus) => void;
  addTaxonomyItem: (list: TaxonomyList, value: string) => void;
  renameTaxonomyItem: (list: TaxonomyList, from: string, to: string) => void;
  removeTaxonomyItem: (list: TaxonomyList, value: string) => void;
  moveTaxonomyItem: (list: TaxonomyList, value: string, dir: -1 | 1) => void;

  /* ui */
  pushToast: (t: Omit<Toast, "id">) => void;
  dismissToast: (id: string) => void;
  resetDemo: () => void;
}

/* ---------- pure helpers (usable in components) ---------- */

export function findUser(s: Pick<Seed, "authors" | "illustrators">, id?: string | null): AnyUser | undefined {
  if (!id) return undefined;
  if (id === "admin") return ADMIN;
  return s.illustrators.find((i) => i.id === id) ?? s.authors.find((a) => a.id === id);
}

/** Illustrators show their studio name; everyone else their own name. */
export const displayName = (u?: AnyUser) => (!u ? "Unknown" : u.role === "illustrator" ? u.displayName : u.name);

export const prefsOf = (s: Pick<Seed, "emailPrefs">, userId: string): EmailPrefs =>
  s.emailPrefs[userId] ?? DEFAULT_EMAIL_PREFS;

/** Messages in a thread the user hasn't read (system lines don't count). */
export function unreadIn(t: Thread, userId: string) {
  const last = t.lastReadAt[userId];
  return t.messages.filter((m) => !m.system && m.senderId !== userId && (!last || m.at > last)).length;
}

const shift = <T,>(arr: T[], index: number, dir: -1 | 1) => {
  const j = index + dir;
  if (index < 0 || j < 0 || j >= arr.length) return arr;
  const next = arr.slice();
  [next[index], next[j]] = [next[j]!, next[index]!];
  return next;
};

/* ---------- store ---------- */

export const useDemo = create<DemoState>()(
  persist(
    (set, get) => {
      const nameOf = (id: string) => displayName(findUser(get(), id));

      /** Adds an in-app notification and shows the email the recipient would get. */
      const notify = (
        userId: string,
        type: NotificationType,
        title: string,
        body: string,
        href: string,
        emailKind?: EmailKind | "account"
      ) => {
        const s = get();
        const prefs = prefsOf(s, userId);
        let email: Notification["email"] = "sent";
        if (!emailKind || userId === "admin") email = "off";
        else if (emailKind !== "account" && !prefs[emailKind]) email = "off";
        else if (emailKind !== "account" && prefs.frequency === "daily") email = "digest";
        const item: Notification = { id: uid("n"), userId, type, title, body, href, at: nowIso(), read: false, email };
        set({ notifications: [item, ...s.notifications] });
        if (userId !== s.userId && email !== "off") {
          const who = nameOf(userId);
          get().pushToast({
            kind: "email",
            title: email === "sent" ? `Email sent to ${who}` : `Added to ${who}'s daily email`,
            body: title,
          });
        }
      };

      const log = (kind: AdminEvent["kind"], text: string, href: string) =>
        set((s) => ({ events: [{ id: uid("e"), at: nowIso(), kind, text, href }, ...s.events].slice(0, 80) }));

      const toast = (t: Omit<Toast, "id">) => get().pushToast(t);

      return {
        ...createSeed(),
        toasts: [],

        /* ---------- session ---------- */
        setRole: (role) => set({ role, userId: role === "visitor" ? null : DEMO_USERS[role] }),
        signIn: (userId) => {
          const u = findUser(get(), userId);
          if (u) set({ role: u.role, userId });
        },
        signOut: () => set({ role: "visitor", userId: null }),
        signUp: ({ role, name, email }) => {
          const now = nowIso();
          const avatar = { initials: initials(name), color: swatch(name) };
          if (role === "author") {
            const a: Author = {
              id: uid("a"),
              role: "author",
              name,
              email,
              location: "",
              bio: "",
              avatar,
              genres: [],
              status: "pending",
              joinedAt: now,
            };
            set((s) => ({ authors: [a, ...s.authors], role: "author", userId: a.id }));
            log("signup", `${name} signed up as an author`, "/admin/moderation");
            notify("admin", "moderation", "New author profile to review", `${name} signed up`, "/admin/moderation");
            return a.id;
          }
          const i: Illustrator = {
            id: uid("i"),
            role: "illustrator",
            name,
            displayName: name,
            email,
            tagline: "Children's Book Illustrator",
            location: "",
            bio: "",
            avatar,
            cover: ART.panorama.src,
            styles: [],
            genres: [],
            ageGroups: [],
            rateMin: 30,
            rateMax: 60,
            availability: "available",
            portfolio: [],
            status: "pending",
            joinedAt: now,
          };
          set((s) => ({ illustrators: [i, ...s.illustrators], role: "illustrator", userId: i.id }));
          log("signup", `${name} signed up as an illustrator`, "/admin/moderation");
          notify("admin", "moderation", "New illustrator profile to review", `${name} signed up`, "/admin/moderation");
          return i.id;
        },

        /* ---------- profiles ---------- */
        updateAuthor: (id, patch) =>
          set((s) => ({ authors: s.authors.map((a) => (a.id === id ? { ...a, ...patch } : a)) })),
        updateIllustrator: (id, patch) =>
          set((s) => ({ illustrators: s.illustrators.map((i) => (i.id === id ? { ...i, ...patch } : i)) })),
        addPortfolioItems: (illustratorId, items) =>
          set((s) => ({
            illustrators: s.illustrators.map((i) =>
              i.id === illustratorId
                ? { ...i, portfolio: [...items.map((it) => ({ id: uid("pf"), ...it })), ...i.portfolio] }
                : i
            ),
          })),
        removePortfolioItem: (illustratorId, itemId) =>
          set((s) => ({
            illustrators: s.illustrators.map((i) =>
              i.id === illustratorId ? { ...i, portfolio: i.portfolio.filter((p) => p.id !== itemId) } : i
            ),
          })),
        movePortfolioItem: (illustratorId, itemId, dir) =>
          set((s) => ({
            illustrators: s.illustrators.map((i) =>
              i.id === illustratorId
                ? { ...i, portfolio: shift(i.portfolio, i.portfolio.findIndex((p) => p.id === itemId), dir) }
                : i
            ),
          })),

        /* ---------- projects ---------- */
        postProject: (input) => {
          const s = get();
          const authorId = s.userId ?? DEMO_USERS.author;
          const p: Project = { id: uid("p"), ...input, authorId, status: "pending", createdAt: nowIso(), saves: 0 };
          set({ projects: [p, ...s.projects] });
          log("project", `${nameOf(authorId)} submitted “${p.title}” for review`, "/admin/moderation");
          notify("admin", "moderation", "New project to review", `${p.title} · ${nameOf(authorId)}`, "/admin/moderation");
          toast({
            kind: "success",
            title: "Project submitted for review",
            body: "An admin approves new projects before illustrators can see them.",
          });
          return p.id;
        },
        updateProject: (id, patch) =>
          set((s) => ({ projects: s.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
        toggleFavourite: (kind, id) => {
          const s = get();
          if (!s.userId) {
            toast({ kind: "info", title: "Sign up to save favourites", body: "Create a free account to keep a shortlist." });
            return;
          }
          const fav = s.favourites[s.userId] ?? { projects: [], illustrators: [] };
          const has = fav[kind].includes(id);
          const nextFav: Favourites = { ...fav, [kind]: has ? fav[kind].filter((x) => x !== id) : [id, ...fav[kind]] };
          set({
            favourites: { ...s.favourites, [s.userId]: nextFav },
            projects:
              kind === "projects"
                ? s.projects.map((p) => (p.id === id ? { ...p, saves: Math.max(0, p.saves + (has ? -1 : 1)) } : p))
                : s.projects,
          });
          toast({ kind: "success", title: has ? "Removed from favourites" : "Saved to favourites" });
        },

        /* ---------- applications & invitations ---------- */
        applyToProject: ({ projectId, message, quote, samples }) => {
          const s = get();
          const me = s.userId ?? DEMO_USERS.illustrator;
          const p = s.projects.find((x) => x.id === projectId)!;
          const app: Application = {
            id: uid("ap"),
            projectId,
            illustratorId: me,
            message,
            quote,
            samples,
            status: "new",
            createdAt: nowIso(),
          };
          set({ applications: [app, ...s.applications] });
          const threadId = get().ensureThread(projectId, me);
          get().sendMessage(threadId, message, samples, { senderId: me, silent: true });
          log("application", `${nameOf(me)} applied to “${p.title}”`, `/projects/${projectId}`);
          toast({ kind: "success", title: "Application sent", body: `${nameOf(p.authorId)} can now reply in Messages.` });
          notify(
            p.authorId,
            "application",
            `New application from ${nameOf(me)}`,
            `${p.title} · quote ${money(quote)}`,
            `/projects/${projectId}`,
            "applications"
          );
          return app.id;
        },
        setApplicationStatus: (applicationId, status) => {
          const s = get();
          const app = s.applications.find((a) => a.id === applicationId);
          if (!app) return;
          const p = s.projects.find((x) => x.id === app.projectId)!;
          set({ applications: s.applications.map((a) => (a.id === applicationId ? { ...a, status } : a)) });
          if (status === "new") return;
          const threadId = get().ensureThread(app.projectId, app.illustratorId);
          get().sendMessage(threadId, `${nameOf(p.authorId)} ${status} this application`, [], {
            senderId: p.authorId,
            system: true,
          });
          const titles: Record<Exclude<ApplicationStatus, "new">, string> = {
            shortlisted: "You've been shortlisted",
            accepted: "Your application was accepted",
            declined: "Application not selected",
          };
          toast({ kind: "success", title: `Application ${status}` });
          notify(
            app.illustratorId,
            "application-update",
            titles[status],
            `${p.title} · ${nameOf(p.authorId)}`,
            `/projects/${p.id}`,
            "applications"
          );
        },
        inviteIllustrator: ({ projectId, illustratorId, message }) => {
          const s = get();
          const p = s.projects.find((x) => x.id === projectId)!;
          const inv: Invitation = {
            id: uid("inv"),
            projectId,
            illustratorId,
            authorId: p.authorId,
            message,
            status: "pending",
            createdAt: nowIso(),
          };
          set({ invitations: [inv, ...s.invitations] });
          const threadId = get().ensureThread(projectId, illustratorId);
          get().sendMessage(threadId, `${nameOf(p.authorId)} invited ${nameOf(illustratorId)} to this project`, [], {
            senderId: p.authorId,
            system: true,
          });
          if (message.trim()) get().sendMessage(threadId, message.trim(), [], { senderId: p.authorId, silent: true });
          log("invitation", `${nameOf(p.authorId)} invited ${nameOf(illustratorId)} to “${p.title}”`, `/projects/${projectId}`);
          toast({ kind: "success", title: `Invitation sent to ${nameOf(illustratorId)}` });
          notify(
            illustratorId,
            "invitation",
            `${nameOf(p.authorId)} invited you to a project`,
            p.title,
            "/dashboard",
            "invitations"
          );
          return inv.id;
        },
        respondToInvitation: (invitationId, status) => {
          const s = get();
          const inv = s.invitations.find((i) => i.id === invitationId);
          if (!inv) return;
          const p = s.projects.find((x) => x.id === inv.projectId)!;
          set({ invitations: s.invitations.map((i) => (i.id === invitationId ? { ...i, status } : i)) });
          const threadId = get().ensureThread(inv.projectId, inv.illustratorId);
          get().sendMessage(threadId, `${nameOf(inv.illustratorId)} ${status} the invitation`, [], {
            senderId: inv.illustratorId,
            system: true,
          });
          toast({ kind: "success", title: status === "accepted" ? "Invitation accepted" : "Invitation declined" });
          notify(
            inv.authorId,
            "invitation-update",
            `${nameOf(inv.illustratorId)} ${status} your invitation`,
            p.title,
            `/messages?thread=${threadId}`,
            "invitations"
          );
        },

        /* ---------- messages ---------- */
        ensureThread: (projectId, illustratorId) => {
          const s = get();
          const found = s.threads.find((t) => t.projectId === projectId && t.illustratorId === illustratorId);
          if (found) return found.id;
          const p = s.projects.find((x) => x.id === projectId)!;
          const t: Thread = {
            id: `t-${projectId}-${illustratorId}`,
            projectId,
            authorId: p.authorId,
            illustratorId,
            messages: [],
            lastReadAt: {},
          };
          set({ threads: [t, ...s.threads] });
          return t.id;
        },
        sendMessage: (threadId, text, images = [], opts = {}) => {
          const s = get();
          const t = s.threads.find((x) => x.id === threadId);
          if (!t) return;
          const sender = opts.senderId ?? s.userId ?? t.authorId;
          const at = nowIso();
          const msg = { id: uid("m"), senderId: sender, text, images, at, ...(opts.system ? { system: true } : {}) };
          set({
            threads: s.threads.map((x) =>
              x.id === threadId
                ? { ...x, messages: [...x.messages, msg], lastReadAt: { ...x.lastReadAt, [sender]: at } }
                : x
            ),
          });
          if (opts.silent || opts.system) return;
          const recipient = sender === t.authorId ? t.illustratorId : t.authorId;
          const p = s.projects.find((x) => x.id === t.projectId);
          notify(
            recipient,
            "message",
            `New message from ${nameOf(sender)}`,
            text || `Sent ${images.length} image${images.length === 1 ? "" : "s"}${p ? ` · ${p.title}` : ""}`,
            `/messages?thread=${threadId}`,
            "messages"
          );
        },
        markThreadRead: (threadId) => {
          const s = get();
          if (!s.userId) return;
          set({
            threads: s.threads.map((t) =>
              t.id === threadId ? { ...t, lastReadAt: { ...t.lastReadAt, [s.userId!]: nowIso() } } : t
            ),
          });
        },

        /* ---------- notifications ---------- */
        markNotificationsRead: (ids) => {
          const s = get();
          set({
            notifications: s.notifications.map((n) =>
              n.userId === s.userId && (!ids || ids.includes(n.id)) ? { ...n, read: true } : n
            ),
          });
        },
        setEmailPrefs: (patch) => {
          const s = get();
          if (!s.userId) return;
          set({ emailPrefs: { ...s.emailPrefs, [s.userId]: { ...prefsOf(s, s.userId), ...patch } } });
        },

        /* ---------- admin ---------- */
        moderate: (kind, id, status) => {
          const s = get();
          const verb: Record<ModStatus, string> = {
            approved: "approved",
            hidden: "hid",
            removed: "removed",
            pending: "moved back to review",
          };
          if (kind === "project") {
            const p = s.projects.find((x) => x.id === id);
            if (!p) return;
            set({ projects: s.projects.map((x) => (x.id === id ? { ...x, status } : x)) });
            log("moderation", `${ADMIN.name} ${verb[status]} “${p.title}”`, `/projects/${id}`);
            toast({ kind: "success", title: `“${p.title}” ${status === "approved" ? "is live" : status === "hidden" ? "is hidden" : status === "removed" ? "was removed" : "is back in review"}` });
            const copy: Record<ModStatus, [string, string]> = {
              approved: ["Your project is live", `${p.title} was approved and is now visible to illustrators.`],
              hidden: ["Your project is hidden", `${p.title} is hidden while we check a few details.`],
              removed: ["Your project was removed", `${p.title} didn't meet the community guidelines.`],
              pending: ["Your project is back in review", p.title],
            };
            notify(p.authorId, "moderation", copy[status][0], copy[status][1], `/projects/${id}`, "account");
            return;
          }
          const u = findUser(s, id);
          if (!u || u.role === "admin") return;
          if (kind === "illustrator")
            set({ illustrators: s.illustrators.map((x) => (x.id === id ? { ...x, status } : x)) });
          else set({ authors: s.authors.map((x) => (x.id === id ? { ...x, status } : x)) });
          log("moderation", `${ADMIN.name} ${verb[status]} ${displayName(u)}'s profile`, "/admin/moderation");
          toast({ kind: "success", title: `${displayName(u)}'s profile ${status === "approved" ? "is approved" : status === "hidden" ? "is hidden" : status === "removed" ? "was removed" : "is back in review"}` });
          const copy: Record<ModStatus, string> = {
            approved: "Your profile is approved",
            hidden: "Your profile is hidden",
            removed: "Your profile was removed",
            pending: "Your profile is back in review",
          };
          notify(id, "moderation", copy[status], APP_NAME, kind === "illustrator" ? `/illustrators/${id}` : "/dashboard", "account");
        },
        addTaxonomyItem: (list, value) => {
          const v = value.trim();
          const s = get();
          if (!v || s.taxonomy[list].some((x) => x.toLowerCase() === v.toLowerCase())) return;
          set({ taxonomy: { ...s.taxonomy, [list]: [...s.taxonomy[list], v] } });
        },
        renameTaxonomyItem: (list, from, to) => {
          const v = to.trim();
          const s = get();
          if (!v || v === from) return;
          const swap = (arr: string[]) => arr.map((x) => (x === from ? v : x));
          set({
            taxonomy: { ...s.taxonomy, [list]: swap(s.taxonomy[list]) },
            projects: s.projects.map((p) =>
              list === "styles" && p.style === from
                ? { ...p, style: v }
                : list === "genres" && p.genre === from
                  ? { ...p, genre: v }
                  : list === "ageGroups" && p.ageGroup === from
                    ? { ...p, ageGroup: v }
                    : p
            ),
            illustrators: s.illustrators.map((i) => ({
              ...i,
              styles: list === "styles" ? swap(i.styles) : i.styles,
              genres: list === "genres" ? swap(i.genres) : i.genres,
              ageGroups: list === "ageGroups" ? swap(i.ageGroups) : i.ageGroups,
            })),
          });
        },
        removeTaxonomyItem: (list, value) => {
          const s = get();
          set({ taxonomy: { ...s.taxonomy, [list]: s.taxonomy[list].filter((x) => x !== value) } });
        },
        moveTaxonomyItem: (list, value, dir) => {
          const s = get();
          const arr = s.taxonomy[list];
          set({ taxonomy: { ...s.taxonomy, [list]: shift(arr, arr.indexOf(value), dir) } });
        },

        /* ---------- ui ---------- */
        pushToast: (t) => set((s) => ({ toasts: [...s.toasts, { id: uid("t"), ...t }].slice(-4) })),
        dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
        resetDemo: () => {
          set({ ...createSeed(), toasts: [] });
          toast({ kind: "info", title: "Demo data reset" });
        },
      };
    },
    {
      name: "ibp-demo",
      version: 2, // v2: artwork paths moved from .webp to the original .jpg files
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { toasts, ...rest } = s;
        return rest;
      },
      migrate: () => createSeed() as unknown as DemoState,
    }
  )
);

/* ---------- hooks ---------- */

/** The signed-in demo user (undefined for visitors). */
export function useMe() {
  const role = useDemo((s) => s.role);
  const userId = useDemo((s) => s.userId);
  const authors = useDemo((s) => s.authors);
  const illustrators = useDemo((s) => s.illustrators);
  return useMemo(() => {
    const user = findUser({ authors, illustrators }, userId);
    return {
      role,
      userId,
      user,
      author: user?.role === "author" ? user : undefined,
      illustrator: user?.role === "illustrator" ? user : undefined,
      isAdmin: role === "admin",
      isVisitor: role === "visitor" || !user,
    };
  }, [role, userId, authors, illustrators]);
}

const NO_FAVS: Favourites = { projects: [], illustrators: [] };
export function useFavourites(): Favourites {
  return useDemo((s) => (s.userId && s.favourites[s.userId]) || NO_FAVS);
}

export function useUnreadMessages() {
  const userId = useDemo((s) => s.userId);
  const threads = useDemo((s) => s.threads);
  return useMemo(
    () =>
      userId
        ? threads
            .filter((t) => t.authorId === userId || t.illustratorId === userId)
            .reduce((n, t) => n + unreadIn(t, userId), 0)
        : 0,
    [userId, threads]
  );
}

export function useMyNotifications() {
  const userId = useDemo((s) => s.userId);
  const all = useDemo((s) => s.notifications);
  return useMemo(() => all.filter((n) => n.userId === userId), [all, userId]);
}
