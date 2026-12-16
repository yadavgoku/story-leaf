export type Role = "visitor" | "author" | "illustrator" | "admin";
export type ModStatus = "pending" | "approved" | "hidden" | "removed";
export type Availability = "available" | "from" | "booked";

/**
 * An avatar is a crop of an artwork (src + focal point + zoom), an uploaded image (src only),
 * or initials on a colour.
 */
export interface AvatarSpec {
  src?: string;
  /** Focal point inside the image, 0–1 */
  fx?: number;
  fy?: number;
  /** 1 = the whole image cover-fitted; 2.5 = much closer */
  zoom?: number;
  initials?: string;
  color?: string;
}

export interface PortfolioItem {
  id: string;
  src: string;
  title: string;
}

export interface Illustrator {
  id: string;
  role: "illustrator";
  /** Person's name */
  name: string;
  /** Public / studio name shown on cards, e.g. "Maya Illustrations" */
  displayName: string;
  email: string;
  tagline: string;
  location: string;
  bio: string;
  avatar: AvatarSpec;
  cover: string;
  coverPosition?: string;
  styles: string[];
  genres: string[];
  ageGroups: string[];
  /** USD per illustrated page */
  rateMin: number;
  rateMax: number;
  availability: Availability;
  /** ISO date: "available from" when availability = from, "booked until" when availability = booked */
  availableFrom?: string;
  portfolio: PortfolioItem[];
  status: ModStatus;
  joinedAt: string;
}

export interface Author {
  id: string;
  role: "author";
  name: string;
  email: string;
  location: string;
  bio: string;
  avatar: AvatarSpec;
  genres: string[];
  status: ModStatus;
  joinedAt: string;
}

export interface AdminUser {
  id: "admin";
  role: "admin";
  name: string;
  email: string;
  avatar: AvatarSpec;
}

export type AnyUser = Author | Illustrator | AdminUser;

export interface Project {
  id: string;
  title: string;
  concept: string;
  authorId: string;
  ageGroup: string;
  style: string;
  genre: string;
  budgetMin: number;
  budgetMax: number;
  /** ISO date */
  deadline: string;
  /** Number of illustrated pages / spreads wanted */
  pages: number;
  cover: string;
  coverPosition?: string;
  status: ModStatus;
  createdAt: string;
  /** How many people saved it (favourites) */
  saves: number;
}

export type ApplicationStatus = "new" | "shortlisted" | "accepted" | "declined";
export interface Application {
  id: string;
  projectId: string;
  illustratorId: string;
  message: string;
  /** Quoted price in USD for the whole project */
  quote: number;
  /** Portfolio image srcs attached as samples */
  samples: string[];
  status: ApplicationStatus;
  createdAt: string;
}

export type InvitationStatus = "pending" | "accepted" | "declined";
export interface Invitation {
  id: string;
  projectId: string;
  illustratorId: string;
  authorId: string;
  message: string;
  status: InvitationStatus;
  createdAt: string;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  images: string[];
  at: string;
  /** System line such as "Emma invited Maya to this project" */
  system?: boolean;
}

/** One conversation = one project + one author + one illustrator */
export interface Thread {
  id: string;
  projectId: string;
  authorId: string;
  illustratorId: string;
  messages: Message[];
  /** userId -> ISO time they last read the thread */
  lastReadAt: Record<string, string>;
}

export type NotificationType =
  | "application"
  | "application-update"
  | "invitation"
  | "invitation-update"
  | "message"
  | "moderation";

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  href: string;
  at: string;
  read: boolean;
  /** What happened on the email side: sent now, queued for the daily digest, or turned off */
  email: "sent" | "digest" | "off";
}

export interface Taxonomy {
  styles: string[];
  genres: string[];
  ageGroups: string[];
}
export type TaxonomyList = keyof Taxonomy;

export interface EmailPrefs {
  applications: boolean;
  invitations: boolean;
  messages: boolean;
  frequency: "instant" | "daily";
}

export interface ActivityWeek {
  /** ISO date of the week's Monday */
  week: string;
  authors: number;
  illustrators: number;
  projects: number;
  applications: number;
}

export interface AdminEvent {
  id: string;
  at: string;
  kind: "signup" | "project" | "application" | "invitation" | "moderation" | "message";
  text: string;
  href: string;
}

export interface Toast {
  id: string;
  kind: "success" | "email" | "info" | "error";
  title: string;
  body?: string;
}

export interface Favourites {
  projects: string[];
  illustrators: string[];
}
