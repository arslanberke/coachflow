import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  cancelLesson,
  createSlot,
  decideLesson,
  deleteSlot,
  fetchLessons,
  fetchPendingRequests,
  requestLesson,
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

export function useDecideLesson() {
  const invalidate = useInvalidateLessons();
  return useMutation({
    mutationFn: ({ lessonId, approve }: { lessonId: string; approve: boolean }) =>
      decideLesson(lessonId, approve),
    onSuccess: invalidate,
  });
}

export function useCancelLesson() {
  const invalidate = useInvalidateLessons();
  return useMutation({ mutationFn: cancelLesson, onSuccess: invalidate });
}
