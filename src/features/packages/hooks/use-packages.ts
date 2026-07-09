import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createPackage,
  fetchMyPackages,
  fetchPackagesThisMonth,
  fetchStudentPackages,
  setPackagePaid,
} from '@/services/packages';

/** Packages of one roster student (coach's student detail page). */
export function useStudentPackages(studentId: string | undefined) {
  return useQuery({
    queryKey: ['packages', studentId],
    queryFn: () => fetchStudentPackages(studentId as string),
    enabled: Boolean(studentId),
  });
}

/** The signed-in student's packages across all their coaches. */
export function useMyPackages(enabled = true) {
  return useQuery({
    queryKey: ['packages', 'mine'],
    queryFn: fetchMyPackages,
    enabled,
  });
}

/** Packages the coach sold in the current month (dashboard revenue). */
export function usePackagesThisMonth(coachId: string | undefined) {
  return useQuery({
    queryKey: ['packages', 'month', coachId],
    queryFn: () => fetchPackagesThisMonth(coachId as string),
    enabled: Boolean(coachId),
  });
}

export function useCreatePackage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPackage,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['packages'] }),
  });
}

export function useSetPackagePaid() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ packageId, isPaid }: { packageId: string; isPaid: boolean }) =>
      setPackagePaid(packageId, isPaid),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['packages'] }),
  });
}
