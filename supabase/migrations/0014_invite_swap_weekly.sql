-- CoachFlow: invite codes, coach lesson swap, weekly schedule summary.

-- ============================================================
-- Invite codes: every roster student gets a short code the coach
-- can share; a signed-up student enters it to link instantly
-- (no need to match the invite email).
-- ============================================================
alter table public.students
  add column invite_code text not null unique
    default upper(substr(md5(gen_random_uuid()::text), 1, 6));

create or replace function public.claim_invite(p_code text)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_student public.students%rowtype;
  v_student_name text;
begin
  select * into v_student
  from public.students
  where invite_code = upper(trim(p_code))
  for update;

  if not found then
    raise exception 'Invite code not found — check it with your coach';
  end if;
  if v_student.profile_id = auth.uid() then
    raise exception 'You are already linked to this coach';
  end if;
  if v_student.profile_id is not null then
    raise exception 'This invite code was already used';
  end if;
  if v_student.coach_id = auth.uid() then
    raise exception 'Coaches cannot claim their own invite codes';
  end if;

  update public.students
  set profile_id = auth.uid()
  where id = v_student.id;

  select full_name into v_student_name from public.profiles where id = auth.uid();

  insert into public.notifications (user_id, type, title, body, data)
  values (
    v_student.coach_id,
    'student_linked',
    'Student linked',
    coalesce(v_student_name, v_student.display_name) ||
      ' joined the app and linked to your roster.',
    jsonb_build_object('student_id', v_student.id)
  );
end;
$$;

grant execute on function public.claim_invite(text) to authenticated;

-- ============================================================
-- Lesson swap: the coach exchanges the students of two confirmed
-- lessons (e.g. back-to-back hours) in one tap; both students
-- are notified of their new time.
-- ============================================================
create or replace function public.swap_lessons(p_lesson_a uuid, p_lesson_b uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_a public.lessons%rowtype;
  v_b public.lessons%rowtype;
  v_profile uuid;
begin
  if p_lesson_a = p_lesson_b then
    raise exception 'Pick two different lessons to swap';
  end if;

  -- Lock both rows in a stable order to avoid deadlocks.
  perform 1 from public.lessons
  where id in (p_lesson_a, p_lesson_b)
  order by id
  for update;

  select * into v_a from public.lessons where id = p_lesson_a;
  select * into v_b from public.lessons where id = p_lesson_b;

  if v_a.id is null or v_b.id is null then
    raise exception 'Lesson not found';
  end if;
  if v_a.coach_id <> auth.uid() or v_b.coach_id <> auth.uid() then
    raise exception 'Only the coach can swap their lessons';
  end if;
  if v_a.status <> 'confirmed' or v_b.status <> 'confirmed' then
    raise exception 'Only confirmed lessons can be swapped';
  end if;
  if v_a.student_id is null or v_b.student_id is null then
    raise exception 'Both lessons need a student';
  end if;
  if v_a.student_id = v_b.student_id then
    raise exception 'These lessons belong to the same student';
  end if;

  update public.lessons
  set student_id = v_b.student_id,
      proposed_starts_at = null, proposed_ends_at = null, reschedule_by = null
  where id = v_a.id;

  update public.lessons
  set student_id = v_a.student_id,
      proposed_starts_at = null, proposed_ends_at = null, reschedule_by = null
  where id = v_b.id;

  -- Student originally on A now has lesson B, and vice versa.
  select profile_id into v_profile from public.students where id = v_a.student_id;
  if v_profile is not null then
    insert into public.notifications (user_id, type, title, body, data)
    values (
      v_profile, 'lesson_swapped', 'Lesson time changed',
      'Your lesson moved to ' || to_char(v_b.starts_at, 'DD Mon HH24:MI') ||
        ' (swapped with another lesson).',
      jsonb_build_object('lesson_id', v_b.id)
    );
  end if;

  select profile_id into v_profile from public.students where id = v_b.student_id;
  if v_profile is not null then
    insert into public.notifications (user_id, type, title, body, data)
    values (
      v_profile, 'lesson_swapped', 'Lesson time changed',
      'Your lesson moved to ' || to_char(v_a.starts_at, 'DD Mon HH24:MI') ||
        ' (swapped with another lesson).',
      jsonb_build_object('lesson_id', v_a.id)
    );
  end if;
end;
$$;

grant execute on function public.swap_lessons(uuid, uuid) to authenticated;

-- ============================================================
-- Lesson focus: an optional comma-separated list of topics worked
-- on in a lesson (e.g. "forehand, servis"). The student's progress
-- card turns these into a per-topic distribution.
-- ============================================================
alter table public.lessons add column focus text;

drop function if exists public.set_lesson_notes(uuid, text);

create or replace function public.set_lesson_notes(
  p_lesson_id uuid,
  p_notes text,
  p_focus text default null
)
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

  update public.lessons
  set notes = v_clean,
      focus = nullif(trim(p_focus), '')
  where id = p_lesson_id;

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

grant execute on function public.set_lesson_notes(uuid, text, text) to authenticated;

-- ============================================================
-- Weekly summary: once per week (on first app launch of the week)
-- the user gets a digest of their confirmed lessons in the next
-- 7 days. Works for both coaches and students.
-- ============================================================
create or replace function public.send_weekly_summary()
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_count int;
  v_times text;
begin
  if exists (
    select 1 from public.notifications
    where user_id = auth.uid()
      and type = 'weekly_summary'
      and created_at >= date_trunc('week', now())
  ) then
    return;
  end if;

  select count(*),
         string_agg(to_char(starts_at, 'Dy DD Mon HH24:MI'), ', ' order by starts_at)
  into v_count, v_times
  from (
    select l.starts_at
    from public.lessons l
    where l.status = 'confirmed'
      and l.starts_at >= now()
      and l.starts_at < now() + interval '7 days'
      and (
        l.coach_id = auth.uid()
        or exists (
          select 1 from public.students s
          where s.id = l.student_id and s.profile_id = auth.uid()
        )
      )
    order by l.starts_at
    limit 5
  ) upcoming;

  if v_count = 0 then
    return;
  end if;

  insert into public.notifications (user_id, type, title, body, data)
  values (
    auth.uid(),
    'weekly_summary',
    'Your week ahead',
    v_count || ' confirmed lesson' || case when v_count = 1 then '' else 's' end ||
      ' in the next 7 days: ' || v_times,
    '{}'::jsonb
  );
end;
$$;

grant execute on function public.send_weekly_summary() to authenticated;
