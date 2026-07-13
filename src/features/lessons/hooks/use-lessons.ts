import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import {
  bookStudent,
  cancelLesson,
  completePastLessons,
  createSlot,
  decideLesson,
  deleteSlot,
  fetchCompletedThisMonth,
  fetchLessons,
  fetchMyHistory,
  fetchMyPendingRequests,
  fetchPendingRequests,
  fetchStudentHistory,
  proposeReschedule,
  requestLesson,
  respondReschedule,
  sendWeeklySummary,
  swapLessons,
  updateLessonNotes,
  withdrawRequest,
} from '@/services/lessons';

/** Lessons of a coach within [from, to). Used by the weekly calendar. */
export function useLessons(coachId: string | undefined, from: Date, to: Date) {
  return useQuery({
    queryKey: ['lessons', coachId, from.toISOString(), to.toISOString()],
    queryFn: () => fetchLessons(coachId as string, from, to),
    enabled: Boolean(coachId),
  });
}

/** Pending booking requests for the coach's dashboard. */
export function usePendingRequests(coachId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['pending-requests', coachId],
    queryFn: () => fetchPendingRequests(coachId as string),
    enabled: Boolean(coachId) && enabled,
  });
}

/** The signed-in student's own pending requests (their dashboard). */
export function useMyPendingRequests(enabled = true) {
  return useQuery({
    queryKey: ['pending-requests', 'mine'],
    queryFn: fetchMyPendingRequests,
    enabled,
  });
}

/** Completed lessons of one roster student (coach's student detail page). */
export function useStudentHistory(studentId: string | undefined) {
  return useQuery({
    queryKey: ['lessons', 'history', studentId],
    queryFn: () => fetchStudentHistory(studentId as string),
    enabled: Boolean(studentId),
  });
}

/** The signed-in student's completed lessons across all their coaches. */
export function useMyHistory(enabled = true) {
  return useQuery({
    queryKey: ['lessons', 'history', 'mine'],
    queryFn: fetchMyHistory,
    enabled,
  });
}

/** Count of the coach's completed lessons in the current month. */
export function useCompletedThisMonth(coachId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['lessons', 'completed-month', coachId],
    queryFn: () => fetchCompletedThisMonth(coachId as string),
    enabled: Boolean(coachId) && enabled,
  });
}

/**
 * On launch, ask the database to mark past confirmed lessons as completed
 * (consuming package credits), then refresh lesson/package data.
 */
export function useCompletePastLessons(enabled: boolean) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!enabled) return;
    void completePastLessons()
      .then(() => sendWeeklySummary())
      .then(() => {
        void queryClient.invalidateQueries({ queryKey: ['lessons'] });
        void queryClient.invalidateQueries({ queryKey: ['packages'] });
        void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      })
      .catch(() => {
        // Non-fatal: history simply refreshes on the next launch.
      });
  }, [enabled, queryClient]);
}

/** Any lesson change invalidates every lesson-related query. */
function useInvalidateLessons() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['lessons'] });
    void queryClient.invalidateQueries({ queryKey: ['pending-requests'] });
    void queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };
}

export function useCreateSlot() {
  const invalidate = useInvalidateLessons();
  return useMutation({ mutationFn: createSlot, onSuccess: invalidate });
}

export function useDeleteSlot() {
  const invalidate = useInvalidateLessons();
  return useMutation({ mutationFn: deleteSlot, onSuccess: invalidate });
}

export function useRequestLesson() {
  const invalidate = useInvalidateLessons();
  return useMutation({ mutationFn: requestLesson, onSuccess: invalidate });
}

export function useBookStudent() {
  const invalidate = useInvalidateLessons();
  return useMutation({
    mutationFn: ({ lessonId, studentId }: { lessonId: string; studentId: string }) =>
      bookStudent(lessonId, studentId),
    onSuccess: invalidate,
  });
}

export function useDecideLesson() {
  const invalidate = useInvalidateLessons();
  return useMutation({
    mutationFn: ({ lessonId, approve }: { lessonId: string; approve: boolean }) =>
      decideLesson(lessonId, approve),
    onSuccess: invalidate,
  });
}

export function useUpdateLessonNotes() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ lessonId, notes, focus }: { lessonId: string; notes: string; focus: string }) =>
      updateLessonNotes(lessonId, notes, focus),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['lessons'] });
    },
  });
}

export function useProposeReschedule() {
  const invalidate = useInvalidateLessons();
  return useMutation({
    mutationFn: ({ lessonId, startsAt, endsAt }: { lessonId: string; startsAt: Date; endsAt: Date }) =>
      proposeReschedule(lessonId, startsAt, endsAt),
    onSuccess: invalidate,
  });
}

export function useRespondReschedule() {
  const invalidate = useInvalidateLessons();
  return useMutation({
    mutationFn: ({ lessonId, accept }: { lessonId: string; accept: boolean }) =>
      respondReschedule(lessonId, accept),
    onSuccess: invalidate,
  });
}

export function useSwapLessons() {
  const invalidate = useInvalidateLessons();
  return useMutation({
    mutationFn: ({ lessonA, lessonB }: { lessonA: string; lessonB: string }) =>
      swapLessons(lessonA, lessonB),
    onSuccess: invalidate,
  });
}

export function useWithdrawRequest() {
  const invalidate = useInvalidateLessons();
  return useMutation({ mutationFn: withdrawRequest, onSuccess: invalidate });
}

export function useCancelLesson() {
  const invalidate = useInvalidateLessons();
  return useMutation({ mutationFn: cancelLesson, onSuccess: invalidate });
}
