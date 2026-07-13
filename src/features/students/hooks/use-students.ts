import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  addStudent,
  claimInvite,
  fetchMyCoaches,
  fetchStudents,
  removeStudent,
  setStudentArchived,
} from '@/services/students';

/** The coach's roster. */
export function useStudents(coachId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['students', coachId],
    queryFn: () => fetchStudents(coachId as string),
    enabled: Boolean(coachId) && enabled,
  });
}

/** For student users: which coaches' rosters am I on? */
export function useMyCoaches(enabled = true) {
  return useQuery({
    queryKey: ['my-coaches'],
    queryFn: fetchMyCoaches,
    enabled,
  });
}

export function useAddStudent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addStudent,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['students'] }),
  });
}

export function useClaimInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: claimInvite,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-coaches'] });
      void queryClient.invalidateQueries({ queryKey: ['lessons'] });
    },
  });
}

export function useSetStudentArchived() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ studentId, archived }: { studentId: string; archived: boolean }) =>
      setStudentArchived(studentId, archived),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['students'] }),
  });
}

export function useRemoveStudent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: removeStudent,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['students'] }),
  });
}
