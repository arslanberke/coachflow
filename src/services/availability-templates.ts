import { supabase } from '@/services/supabase';

export interface AvailabilityTemplate {
  id: string;
  dayOfWeek: number; // 0 = Monday ... 6 = Sunday
  startTime: string; // 'HH:MM'
  endTime: string; // 'HH:MM'
  location: string | null;
}

interface TemplateRow {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  location: string | null;
}

function toTemplate(row: TemplateRow): AvailabilityTemplate {
  return {
    id: row.id,
    dayOfWeek: row.day_of_week,
    startTime: row.start_time.slice(0, 5),
    endTime: row.end_time.slice(0, 5),
    location: row.location,
  };
}

export async function fetchAvailabilityTemplates(): Promise<AvailabilityTemplate[]> {
  const { data, error } = await supabase
    .from('availability_templates')
    .select('id, day_of_week, start_time, end_time, location')
    .order('day_of_week')
    .order('start_time');
  if (error) throw error;
  return (data as TemplateRow[]).map(toTemplate);
}

export async function addAvailabilityTemplate(params: {
  coachId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  location?: string;
}) {
  const { error } = await supabase.from('availability_templates').insert({
    coach_id: params.coachId,
    day_of_week: params.dayOfWeek,
    start_time: params.startTime,
    end_time: params.endTime,
    location: params.location ?? null,
  });
  if (error) throw error;
}

export async function removeAvailabilityTemplate(id: string) {
  const { error } = await supabase.from('availability_templates').delete().eq('id', id);
  if (error) throw error;
}

/**
 * Generate concrete lesson slots from templates for the next `weeks` weeks.
 * Skips slots that already exist at the same time for the same coach.
 */
export async function generateSlotsFromTemplates(params: {
  coachId: string;
  weeks: number;
}) {
  const { data: templates, error: tplError } = await supabase
    .from('availability_templates')
    .select('id, day_of_week, start_time, end_time, location')
    .eq('coach_id', params.coachId);
  if (tplError) throw tplError;
  if (!templates || templates.length === 0) return 0;

  const now = new Date();
  const slots: {
    coach_id: string;
    starts_at: string;
    ends_at: string;
    location: string | null;
  }[] = [];

  for (let w = 0; w < params.weeks; w++) {
    for (const tpl of templates as TemplateRow[]) {
      const monday = new Date(now);
      monday.setDate(now.getDate() - ((now.getDay() + 6) % 7) + w * 7);
      const dayDate = new Date(monday);
      dayDate.setDate(monday.getDate() + tpl.day_of_week);

      const [sh, sm] = tpl.start_time.split(':').map(Number);
      const [eh, em] = tpl.end_time.split(':').map(Number);

      const startsAt = new Date(dayDate);
      startsAt.setHours(sh, sm, 0, 0);
      const endsAt = new Date(dayDate);
      endsAt.setHours(eh, em, 0, 0);

      if (startsAt.getTime() <= Date.now()) continue;

      slots.push({
        coach_id: params.coachId,
        starts_at: startsAt.toISOString(),
        ends_at: endsAt.toISOString(),
        location: tpl.location,
      });
    }
  }

  if (slots.length === 0) return 0;

  const { error: insertError } = await supabase.from('lessons').insert(slots);
  if (insertError) throw insertError;
  return slots.length;
}
