import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { fetchCoachingTypes, updateProfile, updateWorkingHours, uploadAvatar } from '@/services/profile';
import { supabase } from '@/services/supabase';
import { useAuthStore } from '@/store/auth-store';
import type { Profile, UserRole } from '@/types';

async function fetchProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, role, full_name, phone, avatar_url, coaching_type_id, work_start_hour, work_end_hour, created_at',
    )
    .eq('id', userId)
    .single();
  if (error) throw error;
  return {
    id: data.id,
    role: data.role as UserRole,
    fullName: data.full_name,
    phone: data.phone,
    avatarUrl: data.avatar_url,
    coachingTypeId: data.coaching_type_id,
    workStartHour: data.work_start_hour,
    workEndHour: data.work_end_hour,
    createdAt: data.created_at,
  };
}

/** The signed-in user's profile (role decides which UI each screen shows). */
export function useProfile() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['profile', userId],
    queryFn: () => fetchProfile(userId as string),
    enabled: Boolean(userId),
  });
}

/** Available coaching disciplines (tennis, padel, ...) for the sport picker. */
export function useCoachingTypes(enabled = true) {
  return useQuery({
    queryKey: ['coaching-types'],
    queryFn: fetchCoachingTypes,
    enabled,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProfile,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
  });
}

export function useUpdateWorkingHours() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateWorkingHours,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
  });
}

export function useUploadAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: uploadAvatar,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
  });
}
