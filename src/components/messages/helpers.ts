import type { AnyUser, Author, Illustrator, Message, Notification, Project, Thread } from "@/lib/types";

/* ---------- threads ---------- */

export const lastMessageOf = (t: Thread): Message | undefined => t.messages[t.messages.length - 1];

/** ISO time of the latest message (threads sort by this) */
export const lastActivity = (t: Thread) => lastMessageOf(t)?.at ?? "";

/** The other member of a conversation */
export const otherPartyId = (t: Thread, me: string) => (t.authorId === me ? t.illustratorId : t.authorId);

/** "Maya" for Maya Patel (studio: Maya Illustrations), "Emma" for Emma Clarke */
export const firstName = (u?: AnyUser) => (u ? (u.name.split(/\s+/)[0] ?? u.name) : "them");

export const imagesLabel = (n: number) => `Sent ${n} image${n === 1 ? "" : "s"}`;

/** One-line preview for the conversation list */
export function previewOf(m: Message | undefined, me: string): { text: string; system: boolean } {
  if (!m) return { text: "No messages yet", system: true };
  if (m.system) return { text: m.text, system: true };
  const body = m.text.trim() || imagesLabel(m.images.length);
  return { text: m.senderId === me ? `You: ${body}` : body, system: false };
}

/* ---------- simulated replies (demo only) ---------- */

const REPLIES: Record<"author" | "illustrator", { images: string[]; question: string[]; text: string[] }> = {
  // what an illustrator says back
  illustrator: {
    images: [
      "Thank you for the references! They really help. I'll work them into the first sketches.",
      "Love these, thanks for sharing. I can see the mood you're after now.",
    ],
    question: [
      "Good question! Let me try a couple of options and share them here tomorrow.",
      "Yes, that's easy to do. I'll show you in the next round of sketches.",
    ],
    text: [
      "Sounds good! I'll put together a few pencil roughs and share them here.",
      "Great idea, thank you! I'll work it into the next sketches.",
      "Happy to help. Let me know if anything else comes to mind.",
    ],
  },
  // what an author says back
  author: {
    images: [
      "These look great! Let me take a closer look tonight.",
      "Oh, I love the colours in these. Thank you for sharing them!",
    ],
    question: [
      "Good question. Let me think it over and get back to you today.",
      "Yes, that works for me. Go ahead!",
    ],
    text: [
      "Perfect, thank you! That works for me.",
      "Lovely, thanks! Looking forward to the next step.",
      "Thank you, that's really helpful.",
    ],
  },
};

/** A short, friendly reply that fits what was sent: images, a question or a plain message. */
export function replyFor(otherRole: "author" | "illustrator", withImages: boolean, seed: number, text = "") {
  const kind = withImages ? "images" : text.includes("?") ? "question" : "text";
  const list = REPLIES[otherRole][kind];
  return list[seed % list.length]!;
}

/* ---------- notifications ---------- */

/** Finds the project a notification is about (for its cover thumbnail). */
export function projectOfNotification(n: Notification, projects: Project[], threads: Thread[]): Project | undefined {
  const threadId = n.href.match(/[?&]thread=([^&]+)/)?.[1];
  if (threadId) {
    const t = threads.find((x) => x.id === decodeURIComponent(threadId));
    if (t) return projects.find((p) => p.id === t.projectId);
  }
  const projectId = n.href.match(/^\/projects\/([^/?#]+)/)?.[1];
  if (projectId) {
    const p = projects.find((x) => x.id === projectId);
    if (p) return p;
  }
  const text = `${n.title} ${n.body}`.toLowerCase();
  return projects
    .filter((p) => text.includes(p.title.toLowerCase()))
    .sort((a, b) => b.title.length - a.title.length)[0];
}

/** For profile alerts ("Noah Bennett signed up"): the person the notification is about. */
export function personOfNotification(n: Notification, people: (Author | Illustrator)[]): Author | Illustrator | undefined {
  if (!n.title.toLowerCase().includes("profile")) return undefined;
  const text = `${n.title} ${n.body}`;
  return people.find((u) => text.includes(u.name) || (u.role === "illustrator" && text.includes(u.displayName)));
}
