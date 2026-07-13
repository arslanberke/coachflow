import { supabase } from '@/services/supabase';
import type { Student } from '@/types';

interface StudentRow {
  id: string;
  coach_id: string;
  profile_id: string | null;
  display_name: string;
  phone: string | null;
  invite_email: string | null;
  invite_code: string;
  archived_at: string | null;
  created_at: string;
}

function toStudent(row: StudentRow): Student {
  return {
    id: row.id,
    coachId: row.coach_id,
    profileId: row.profile_id,
    displayName: row.display_name,
    phone: row.phone,
    inviteEmail: row.invite_email,
    inviteCode: row.invite_code,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
  };
}

/** The coach's roster. */
export async function fetchStudents(coachId: string): Promise<Student[]> {
  const { data, error } = await supabase
    .from('students')
    .select('*')
    .eq('coach_id', coachId)
    .order('display_name');
  if (error) throw error;
  return (data as StudentRow[]).map(toStudent);
}

/** Coach adds a student. If the email matches a future sign-up, they get linked. */
export async function addStudent(params: {
  coachId: string;
  displayName: string;
  inviteEmail?: string;
  phone?: string;
}) {
  const { error } = await supabase.from('students').insert({
    coach_id: params.coachId,
    display_name: params.displayName,
    invite_email: params.inviteEmail || null,
    phone: params.phone || null,
  });
  if (error) throw error;
}

/** Coach archives (or restores) a student without losing their history. */
export async function setStudentArchived(studentId: string, archived: boolean) {
  const { error } = await supabase
    .from('students')
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq('id', studentId);
  if (error) throw error;
}

export async function removeStudent(studentId: string) {
  const { error } = await supabase.from('students').delete().eq('id', studentId);
  if (error) throw error;
}

/** A signed-in student links to a coach's roster with an invite code. */
export async function claimInvite(code: string) {
  const { error } = await supabase.rpc('claim_invite', { p_code: code });
  if (error) throw error;
}

/** For a student user: the coaches whose roster they are on. */
export async function fetchMyCoaches(): Promise<{ coachId: string; coachName: string }[]> {
  const { data, error } = await supabase
    .from('students')
    .select('coach_id, profiles!students_coach_id_fkey(full_name)');
  if (error) throw error;
  // Without generated DB types supabase-js can't tell this join is
  // many-to-one, so normalize both object and array shapes.
  const rows = data as unknown as {
    coach_id: string;
    profiles: { full_name: string } | { full_name: string }[] | null;
  }[];
  return rows.map((row) => {
    const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    return { coachId: row.coach_id, coachName: profile?.full_name || 'Coach' };
  });
}
