import { supabase } from '@/services/supabase';
import type { CoachingType } from '@/types';

/** All coaching disciplines (tennis, padel, ...) — readable by everyone. */
export async function fetchCoachingTypes(): Promise<CoachingType[]> {
  const { data, error } = await supabase
    .from('coaching_types')
    .select('id, name, slug')
    .order('name');
  if (error) throw error;
  return data as CoachingType[];
}

export interface UpdateProfileParams {
  userId: string;
  fullName: string;
  phone?: string;
  coachingTypeId?: string | null;
}

/** Updates the signed-in user's own profile (RLS restricts to their row). */
export async function updateProfile(params: UpdateProfileParams) {
  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: params.fullName,
      phone: params.phone || null,
      coaching_type_id: params.coachingTypeId ?? null,
    })
    .eq('id', params.userId);
  if (error) throw error;
}
