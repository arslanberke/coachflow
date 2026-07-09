-- CoachFlow Sprint 8: students can withdraw a pending lesson request.
--
-- Design notes:
-- * Withdrawing reverts a 'requested' lesson back to a fresh 'available'
--   slot (the mirror image of request_lesson) and tells the coach, so
--   they don't approve a request that no longer stands. Like the other
--   state transitions it lives in a SECURITY DEFINER function.

create or replace function public.withdraw_request(p_lesson_id uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_lesson public.lessons%rowtype;
  v_is_requester boolean;
  v_student_name text;
begin
  select * into v_lesson from public.lessons where id = p_lesson_id for update;
  if not found then
    raise exception 'Lesson not found';
  end if;
  if v_lesson.status <> 'requested' then
    raise exception 'Only pending requests can be withdrawn';
  end if;

  select true, s.display_name into v_is_requester, v_student_name
  from public.students s
  where s.id = v_lesson.student_id and s.profile_id = auth.uid();
  if v_is_requester is not true then
    raise exception 'Only the student who requested this slot can withdraw it';
  end if;

  update public.lessons
  set status = 'available', student_id = null
  where id = p_lesson_id;

  insert into public.notifications (user_id, type, title, body, data)
  values (
    v_lesson.coach_id,
    'booking_withdrawn',
    'Request withdrawn',
    coalesce(v_student_name, 'A student') || ' withdrew the request for ' ||
      to_char(v_lesson.starts_at, 'DD Mon HH24:MI') || '. The slot is open again.',
    jsonb_build_object('lesson_id', v_lesson.id)
  );
end;
$$;

grant execute on function public.withdraw_request(uuid) to authenticated;
