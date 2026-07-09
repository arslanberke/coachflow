import { supabase } from '@/services/supabase';
import type { LessonPackage } from '@/types';

interface PackageRow {
  id: string;
  coach_id: string;
  student_id: string;
  total_lessons: number;
  used_lessons: number;
  is_paid: boolean;
  price_cents: number | null;
  currency: string;
  created_at: string;
  students: { display_name: string } | null;
}

function toPackage(row: PackageRow): LessonPackage {
  return {
    id: row.id,
    coachId: row.coach_id,
    studentId: row.student_id,
    totalLessons: row.total_lessons,
    usedLessons: row.used_lessons,
    isPaid: row.is_paid,
    priceCents: row.price_cents,
    currency: row.currency,
    createdAt: row.created_at,
    studentName: row.students?.display_name ?? null,
  };
}

/** Packages of one roster student (coach view). */
export async function fetchStudentPackages(studentId: string): Promise<LessonPackage[]> {
  const { data, error } = await supabase
    .from('lesson_packages')
    .select('*, students(display_name)')
    .eq('student_id', studentId)
    .order('created_at');
  if (error) throw error;
  return (data as PackageRow[]).map(toPackage);
}

/** All packages the signed-in student can see (their own, across coaches). */
export async function fetchMyPackages(): Promise<LessonPackage[]> {
  const { data, error } = await supabase
    .from('lesson_packages')
    .select('*, students(display_name)')
    .order('created_at');
  if (error) throw error;
  return (data as PackageRow[]).map(toPackage);
}

/** Packages the signed-in coach sold since the start of the current month. */
export async function fetchPackagesThisMonth(coachId: string): Promise<LessonPackage[]> {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const { data, error } = await supabase
    .from('lesson_packages')
    .select('*, students(display_name)')
    .eq('coach_id', coachId)
    .gte('created_at', monthStart.toISOString())
    .order('created_at');
  if (error) throw error;
  return (data as PackageRow[]).map(toPackage);
}

/** Coach sells a package (e.g. 10 lessons) to a roster student. */
export async function createPackage(params: {
  coachId: string;
  studentId: string;
  totalLessons: number;
  priceCents?: number;
  isPaid?: boolean;
}) {
  const { error } = await supabase.from('lesson_packages').insert({
    coach_id: params.coachId,
    student_id: params.studentId,
    total_lessons: params.totalLessons,
    price_cents: params.priceCents ?? null,
    is_paid: params.isPaid ?? false,
  });
  if (error) throw error;
}

/** Coach marks a package's payment as received (or reverts it). */
export async function setPackagePaid(packageId: string, isPaid: boolean) {
  const { error } = await supabase
    .from('lesson_packages')
    .update({ is_paid: isPaid })
    .eq('id', packageId);
  if (error) throw error;
}
