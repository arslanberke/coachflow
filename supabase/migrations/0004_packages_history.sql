-- CoachFlow Sprint 4: lesson packages and lesson history.
--
-- Design notes:
-- * lesson_packages already exists (0001). A package is a prepaid bundle
--   ("10 lessons"). Completed lessons consume credits from the student's
--   oldest package that still has room.
-- * Lessons auto-complete: any confirmed lesson whose end time has passed
--   becomes 'completed'. The app calls complete_past_lessons() on launch;
--   the function is idempotent and safe to call from any signed-in user
--   because it only applies a deterministic state fact.

-- ============================================================
-- Students can see their own packages (remaining credits).
-- ============================================================
create policy "Students read their own packages"
  on public.lesson_packages for select using (
    exists (
      select 1 from public.students s
      where s.id = lesson_packages.student_id
        and s.profile_id = auth.uid()
    )
  );

-- ============================================================
-- Auto-complete past confirmed lessons and consume package credits.
-- ============================================================
create or replace function public.complete_past_lessons()
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_lesson record;
  v_package_id uuid;
begin
  for v_lesson in
    select id, coach_id, student_id
    from public.lessons
    where status = 'confirmed' and ends_at < now()
    for update skip locked
  loop
    -- Oldest package of this student with credits left, if any.
    select p.id into v_package_id
    from public.lesson_packages p
    where p.coach_id = v_lesson.coach_id
      and p.student_id = v_lesson.student_id
      and p.used_lessons < p.total_lessons
    order by p.created_at
    limit 1;

    update public.lessons
    set status = 'completed', package_id = v_package_id
    where id = v_lesson.id;

    if v_package_id is not null then
      update public.lesson_packages
      set used_lessons = used_lessons + 1
      where id = v_package_id;
    end if;

    v_package_id := null;
  end loop;
end;
$$;

grant execute on function public.complete_past_lessons() to authenticated;
