/**
 * Core domain types shared across the app.
 *
 * The app is designed for any kind of private coaching (tennis, padel,
 * swimming, music, ...). Sport/discipline is data, never hardcoded logic.
 */

/** Roles are stored in the `profiles` table and are extendable (e.g. 'admin'). */
export type UserRole = 'coach' | 'student' | 'admin';

/** Lifecycle of a single lesson slot. */
export type LessonStatus =
  | 'available' // open slot published by the coach
  | 'requested' // a student asked to book this slot
  | 'confirmed' // the coach approved the request
  | 'completed'
  | 'cancelled';

export interface Profile {
  id: string;
  role: UserRole;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  coachingTypeId: string | null;
  workStartHour: number; // first working hour shown on the day view (0-23)
  workEndHour: number; // exclusive end hour (1-24)
  createdAt: string;
}

export interface CoachingType {
  id: string;
  name: string; // e.g. "Tennis", "Padel", "Piano"
  slug: string;
}

/** A roster entry: a student managed by a coach. */
export interface Student {
  id: string;
  coachId: string;
  profileId: string | null; // null until the student signs up with invite_email
  displayName: string;
  phone: string | null;
  inviteEmail: string | null;
  inviteCode: string; // short code the coach shares so the student can link
  archivedAt: string | null; // set when the coach archives this student
  createdAt: string;
}

/** A time slot on a coach's calendar (see LessonStatus for the lifecycle). */
export interface Lesson {
  id: string;
  coachId: string;
  studentId: string | null;
  startsAt: string;
  endsAt: string;
  status: LessonStatus;
  location: string | null;
  notes: string | null;
  focus: string | null; // comma-separated topics worked on (e.g. "forehand, servis")
  proposedStartsAt: string | null; // pending reschedule proposal, if any
  proposedEndsAt: string | null;
  rescheduleBy: string | null; // profile id of whoever proposed it
  requestedAt: string | null; // when the pending request was made
  studentName?: string | null; // joined display_name, when available
}

/** A prepaid lesson bundle a coach sells to a roster student. */
export interface LessonPackage {
  id: string;
  coachId: string;
  studentId: string;
  totalLessons: number;
  usedLessons: number;
  isPaid: boolean;
  priceCents: number | null;
  currency: string;
  createdAt: string;
  studentName?: string | null; // joined display_name, when available
}

/** In-app notification (push delivery via Expo Notifications). */
export interface AppNotification {
  id: string;
  type: string; // 'slot_opened' | 'booking_requested' | 'booking_confirmed' | ...
  title: string;
  body: string;
  data: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
}
