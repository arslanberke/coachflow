-- CoachFlow Sprint 10: in-app reminders for upcoming lessons.
--
-- Design notes:
-- * Reminders are in-app notifications (no push — that needs an Apple
--   Developer account). The app calls send_lesson_reminders() on launch,
--   same pattern as complete_past_lessons().
-- * lessons.reminder_sent_at makes the function idempotent: each lesson
--   produces at most one reminder for the student and one for the coach.

alter table public.lessons add column reminder_sent_at timestamptz;

-- Send a reminder for every confirmed lesson starting within the next
-- 24 hours that hasn't been reminded about yet.
create or replace function public.send_lesson_reminders()
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_lesson record;
begin
  for v_lesson in
    select l.id, l.coach_id, l.starts_at, l.location,
           s.profile_id as student_profile, s.display_name as student_name
    from public.lessons l
    left join public.students s on s.id = l.student_id
    where l.status = 'confirmed'
      and l.reminder_sent_at is null
      and l.starts_at > now()
      and l.starts_at <= now() + interval '24 hours'
    for update of l skip locked
  loop
    update public.lessons
    set reminder_sent_at = now()
    where id = v_lesson.id;

    if v_lesson.student_profile is not null then
      insert into public.notifications (user_id, type, title, body, data)
      values (
        v_lesson.student_profile,
        'lesson_reminder',
        'Upcoming lesson',
        'Reminder: your lesson is on ' || to_char(v_lesson.starts_at, 'DD Mon HH24:MI') ||
          coalesce(' at ' || v_lesson.location, '') || '.',
        jsonb_build_object('lesson_id', v_lesson.id)
      );
    end if;

    insert into public.notifications (user_id, type, title, body, data)
    values (
      v_lesson.coach_id,
      'lesson_reminder',
      'Upcoming lesson',
      'Reminder: lesson with ' || coalesce(v_lesson.student_name, 'a student') ||
        ' on ' || to_char(v_lesson.starts_at, 'DD Mon HH24:MI') ||
        coalesce(' at ' || v_lesson.location, '') || '.',
      jsonb_build_object('lesson_id', v_lesson.id)
    );
  end loop;
end;
$$;

grant execute on function public.send_lesson_reminders() to authenticated;
