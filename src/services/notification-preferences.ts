import { supabase } from '@/services/supabase';

/** One "I can attend" window: a day of the week plus a time range. */
export interface NotificationPreference {
  id: string;
  dayOfWeek: number; // 0 = Monday ... 6 = Sunday
  startTime: string; // 'HH:MM'
  endTime: string; // 'HH:MM'
}

interface PreferenceRow {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
}

export async function fetchNotificationPreferences(): Promise<NotificationPreference[]> {
  const { data, error } = await supabase
    .from('notification_preferences')
    .select('id, day_of_week, start_time, end_time')
    .order('day_of_week')
    .order('start_time');
  if (error) throw error;
  return (data as PreferenceRow[]).map((row) => ({
    id: row.id,
    dayOfWeek: row.day_of_week,
    startTime: row.start_time.slice(0, 5),
    endTime: row.end_time.slice(0, 5),
  }));
}

export async function addNotificationPreference(params: {
  userId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}) {
  const { error } = await supabase.from('notification_preferences').insert({
    user_id: params.userId,
    day_of_week: params.dayOfWeek,
    start_time: params.startTime,
    end_time: params.endTime,
  });
  if (error) throw error;
}

export async function removeNotificationPreference(id: string) {
  const { error } = await supabase.from('notification_preferences').delete().eq('id', id);
  if (error) throw error;
}
