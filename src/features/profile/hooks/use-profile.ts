import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/services/supabase';
import { useAuthStore } from '@/store/auth-store';
import type { Profile, UserRole } from '@/types';

async function fetchProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, role, full_name, phone, avatar_url, created_at')
    .eq('id', userId)
    .single();
  if (error) throw error;
  return {
    id: data.id,
    role: data.role as UserRole,
    fullName: data.full_name,
    phone: data.phone,
    avatarUrl: data.avatar_url,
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
