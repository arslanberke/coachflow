-- CoachFlow: student-facing value — low-credit alerts and lesson summary notes.

-- ============================================================
-- Low-credit / exhausted package alerts for students.
-- complete_past_lessons now notifies the student when their package
-- drops to one remaining credit or runs out entirely.
-- ============================================================
create or replace function public.complete_past_lessons()
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_lesson record;
  v_package_id uuid;
  v_remaining int;
  v_student_profile uuid;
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
      where id = v_package_id
      returning total_lessons - used_lessons into v_remaining;

      select s.profile_id into v_student_profile
      from public.students s where s.id = v_lesson.student_id;

      if v_student_profile is not null and v_remaining <= 1 then
        insert into public.notifications (user_id, type, title, body, data)
        values (
          v_student_profile,
          case when v_remaining = 0 then 'package_exhausted' else 'package_low' end,
          case when v_remaining = 0 then 'Package finished' else 'One lesson left' end,
          case when v_remaining = 0
            then 'Your lesson package is used up. Talk to your coach about renewing it.'
            else 'Only one lesson is left in your package.'
          end,
          jsonb_build_object('package_id', v_package_id)
        );
      end if;
    end if;

    v_package_id := null;
    v_remaining := null;
    v_student_profile := null;
  end loop;
end;
$$;

-- ============================================================
-- Lesson summary: saving a note on a completed lesson notifies
-- the student ("here's what we worked on today").
-- ============================================================
create or replace function public.set_lesson_notes(p_lesson_id uuid, p_notes text)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_lesson public.lessons%rowtype;
  v_student_profile uuid;
  v_coach_name text;
  v_clean text;
begin
  select * into v_lesson from public.lessons where id = p_lesson_id for update;
  if not found then
    raise exception 'Lesson not found';
  end if;
  if v_lesson.coach_id <> auth.uid() then
    raise exception 'Only the coach can edit lesson notes';
  end if;

  v_clean := nullif(trim(p_notes), '');

  update public.lessons set notes = v_clean where id = p_lesson_id;

  -- Notify the student only when a fresh, non-empty note is written.
  if v_clean is not null and v_clean is distinct from v_lesson.notes
     and v_lesson.status = 'completed' then
    select s.profile_id into v_student_profile
    from public.students s where s.id = v_lesson.student_id;

    if v_student_profile is not null then
      select full_name into v_coach_name from public.profiles where id = auth.uid();
      insert into public.notifications (user_id, type, title, body, data)
      values (
        v_student_profile,
        'lesson_summary',
        'Lesson summary',
        coalesce(v_coach_name, 'Your coach') || ' — ' ||
          to_char(v_lesson.starts_at, 'DD Mon') || ': ' || left(v_clean, 200),
        jsonb_build_object('lesson_id', v_lesson.id)
      );
    end if;
  end if;
end;
$$;

grant execute on function public.set_lesson_notes(uuid, text) to authenticated;
