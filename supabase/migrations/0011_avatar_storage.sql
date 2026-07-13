-- CoachFlow Sprint 14: Avatar storage bucket.
--
-- Creates a public `avatars` bucket in Supabase Storage so users can
-- upload profile photos. The bucket is public-read so avatar URLs work
-- without authentication.

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- Allow authenticated users to upload to their own folder (avatars/<user_id>/).
create policy "Users upload their own avatar"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users update their own avatar"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Anyone can read avatars"
  on storage.objects for select
  using (bucket_id = 'avatars');
