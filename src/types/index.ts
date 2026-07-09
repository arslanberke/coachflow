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
  createdAt: string;
}

export interface CoachingType {
  id: string;
  name: string; // e.g. "Tennis", "Padel", "Piano"
  slug: string;
}
