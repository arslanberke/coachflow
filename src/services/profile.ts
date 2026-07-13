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

/** Coach sets the working-hour range shown on the calendar day view. */
export async function updateWorkingHours(params: {
  userId: string;
  workStartHour: number;
  workEndHour: number;
}) {
  const { error } = await supabase
    .from('profiles')
    .update({
      work_start_hour: params.workStartHour,
      work_end_hour: params.workEndHour,
    })
    .eq('id', params.userId);
  if (error) throw error;
}

/**
 * Uploads an avatar image to Supabase Storage and updates the profile's
 * avatar_url. The `avatars` bucket must exist in Supabase Storage (public).
 */
export async function uploadAvatar(params: {
  userId: string;
  uri: string;
}): Promise<string> {
  const fileExt = params.uri.split('.').pop()?.toLowerCase() ?? 'jpg';
  const fileName = `${params.userId}.${fileExt}`;
  const filePath = `${params.userId}/${fileName}`;

  const formData = new FormData();
  formData.append('file', {
    uri: params.uri,
    name: fileName,
    type: `image/${fileExt === 'jpg' ? 'jpeg' : fileExt}`,
  } as unknown as Blob);

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(filePath, formData, { upsert: true });
  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
  const publicUrl = `${data.publicUrl}?t=${Date.now()}`;

  const { error: updateError } = await supabase
    .from('profiles')
    .update({ avatar_url: publicUrl })
    .eq('id', params.userId);
  if (updateError) throw updateError;

  return publicUrl;
}
