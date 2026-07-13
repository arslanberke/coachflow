import { supabase } from '@/services/supabase';
import type { Lesson, LessonStatus } from '@/types';

interface LessonRow {
  id: string;
  coach_id: string;
  student_id: string | null;
  starts_at: string;
  ends_at: string;
  status: LessonStatus;
  location: string | null;
  notes: string | null;
  focus: string | null;
  proposed_starts_at: string | null;
  proposed_ends_at: string | null;
  reschedule_by: string | null;
  requested_at: string | null;
  students: { display_name: string } | null;
}

function toLesson(row: LessonRow): Lesson {
  return {
    id: row.id,
    coachId: row.coach_id,
    studentId: row.student_id,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    status: row.status,
    location: row.location,
    notes: row.notes,
    focus: row.focus,
    proposedStartsAt: row.proposed_starts_at,
    proposedEndsAt: row.proposed_ends_at,
    rescheduleBy: row.reschedule_by,
    requestedAt: row.requested_at,
    studentName: row.students?.display_name ?? null,
  };
}

/** Lessons of one coach within a time range (works for coach and roster students). */
export async function fetchLessons(coachId: string, from: Date, to: Date): Promise<Lesson[]> {
  const { data, error } = await supabase
    .from('lessons')
    .select('*, students(display_name)')
    .eq('coach_id', coachId)
    .gte('starts_at', from.toISOString())
    .lt('starts_at', to.toISOString())
    .neq('status', 'cancelled')
    .order('starts_at');
  if (error) throw error;
  return (data as LessonRow[]).map(toLesson);
}

/** Pending requests on the coach's calendar (dashboard). */
export async function fetchPendingRequests(coachId: string): Promise<Lesson[]> {
  const { data, error } = await supabase
    .from('lessons')
    .select('*, students(display_name)')
    .eq('coach_id', coachId)
    .eq('status', 'requested')
    // First come, first served: oldest request on top (legacy rows
    // without a timestamp are treated as oldest).
    .order('requested_at', { ascending: true, nullsFirst: true })
    .order('starts_at');
  if (error) throw error;
  return (data as LessonRow[]).map(toLesson);
}

/** Completed lessons of one roster student, newest first (coach view). */
export async function fetchStudentHistory(studentId: string): Promise<Lesson[]> {
  const { data, error } = await supabase
    .from('lessons')
    .select('*, students(display_name)')
    .eq('student_id', studentId)
    .eq('status', 'completed')
    .order('starts_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data as LessonRow[]).map(toLesson);
}

/** The signed-in student's completed lessons across all their coaches. */
export async function fetchMyHistory(): Promise<Lesson[]> {
  // Their own roster rows are readable under RLS; lessons are filtered by
  // those roster ids so we only get lessons they were the student of.
  const { data: roster, error: rosterError } = await supabase
    .from('students')
    .select('id');
  if (rosterError) throw rosterError;
  const rosterIds = (roster as { id: string }[]).map((r) => r.id);
  if (rosterIds.length === 0) return [];

  const { data, error } = await supabase
    .from('lessons')
    .select('*, students(display_name)')
    .in('student_id', rosterIds)
    .eq('status', 'completed')
    .order('starts_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data as LessonRow[]).map(toLesson);
}

const WEEK_MS = 7 * 24 * 60 * 60_000;

/** Coach publishes an open slot, optionally repeated weekly. */
export async function createSlot(params: {
  coachId: string;
  startsAt: Date;
  endsAt: Date;
  location?: string;
  repeatWeeks?: number;
}) {
  const weeks = Math.min(12, Math.max(1, params.repeatWeeks ?? 1));
  const rows = Array.from({ length: weeks }, (_, i) => ({
    coach_id: params.coachId,
    starts_at: new Date(params.startsAt.getTime() + i * WEEK_MS).toISOString(),
    ends_at: new Date(params.endsAt.getTime() + i * WEEK_MS).toISOString(),
    location: params.location ?? null,
  }));
  const { error } = await supabase.from('lessons').insert(rows);
  if (error) throw error;
}

/** Number of the coach's completed lessons since the start of the current month. */
export async function fetchCompletedThisMonth(coachId: string): Promise<number> {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const { count, error } = await supabase
    .from('lessons')
    .select('id', { count: 'exact', head: true })
    .eq('coach_id', coachId)
    .eq('status', 'completed')
    .gte('starts_at', monthStart.toISOString());
  if (error) throw error;
  return count ?? 0;
}

/** Coach writes or edits the note on one of their lessons. */
export async function updateLessonNotes(lessonId: string, notes: string, focus: string) {
  const { error } = await supabase.rpc('set_lesson_notes', {
    p_lesson_id: lessonId,
    p_notes: notes,
    p_focus: focus,
  });
  if (error) throw error;
}

/** Coach removes an open (unbooked) slot entirely. */
export async function deleteSlot(lessonId: string) {
  const { error } = await supabase
    .from('lessons')
    .delete()
    .eq('id', lessonId)
    .eq('status', 'available');
  if (error) throw error;
}

// State transitions live in database functions so the rules are enforced
// server-side (see supabase/migrations/0002_lesson_booking.sql).

/** Student asks to book an available slot. */
export async function requestLesson(lessonId: string) {
  const { error } = await supabase.rpc('request_lesson', { p_lesson_id: lessonId });
  if (error) throw error;
}

/** Coach approves (true) or rejects (false) a pending request. */
export async function decideLesson(lessonId: string, approve: boolean) {
  const { error } = await supabase.rpc('decide_lesson', {
    p_lesson_id: lessonId,
    p_approve: approve,
  });
  if (error) throw error;
}

/**
 * Marks past confirmed lessons as completed and consumes package credits.
 * Idempotent; called on app launch.
 */
export async function completePastLessons() {
  const { error } = await supabase.rpc('complete_past_lessons');
  if (error) throw error;
}

/** Coach or booked student proposes a new time for a confirmed lesson. */
export async function proposeReschedule(lessonId: string, startsAt: Date, endsAt: Date) {
  const { error } = await supabase.rpc('propose_reschedule', {
    p_lesson_id: lessonId,
    p_starts_at: startsAt.toISOString(),
    p_ends_at: endsAt.toISOString(),
  });
  if (error) throw error;
}

/** The other party accepts (moves the lesson) or declines the proposal. */
export async function respondReschedule(lessonId: string, accept: boolean) {
  const { error } = await supabase.rpc('respond_reschedule', {
    p_lesson_id: lessonId,
    p_accept: accept,
  });
  if (error) throw error;
}

/** Student withdraws their own pending request; the slot reopens. */
export async function withdrawRequest(lessonId: string) {
  const { error } = await supabase.rpc('withdraw_request', { p_lesson_id: lessonId });
  if (error) throw error;
}

/** The signed-in student's pending requests across all their coaches. */
export async function fetchMyPendingRequests(): Promise<Lesson[]> {
  const { data: roster, error: rosterError } = await supabase
    .from('students')
    .select('id');
  if (rosterError) throw rosterError;
  const rosterIds = (roster as { id: string }[]).map((r) => r.id);
  if (rosterIds.length === 0) return [];

  const { data, error } = await supabase
    .from('lessons')
    .select('*, students(display_name)')
    .in('student_id', rosterIds)
    .eq('status', 'requested')
    .order('starts_at');
  if (error) throw error;
  return (data as LessonRow[]).map(toLesson);
}

/** Coach books one of their open slots directly for a roster student. */
export async function bookStudent(lessonId: string, studentId: string) {
  const { error } = await supabase.rpc('book_student', {
    p_lesson_id: lessonId,
    p_student_id: studentId,
  });
  if (error) throw error;
}

/** Coach exchanges the students of two confirmed lessons; both are notified. */
export async function swapLessons(lessonA: string, lessonB: string) {
  const { error } = await supabase.rpc('swap_lessons', {
    p_lesson_a: lessonA,
    p_lesson_b: lessonB,
  });
  if (error) throw error;
}

/**
 * Once per week, asks the database to post a digest of the user's
 * confirmed lessons in the next 7 days. Idempotent; called on launch.
 */
export async function sendWeeklySummary() {
  const { error } = await supabase.rpc('send_weekly_summary');
  if (error) throw error;
}

/** Coach or booked student cancels; the slot reopens and students are notified. */
export async function cancelLesson(lessonId: string) {
  const { error } = await supabase.rpc('cancel_lesson', { p_lesson_id: lessonId });
  if (error) throw error;
}
