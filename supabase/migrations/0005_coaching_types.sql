-- Sprint 6: seed the built-in coaching disciplines so coaches can pick
-- their sport on the profile settings screen. The list stays data-driven —
-- new disciplines are added here (or via the dashboard), never in app code.

insert into public.coaching_types (name, slug) values
  ('Padel', 'padel'),
  ('Swimming', 'swimming'),
  ('Pilates', 'pilates'),
  ('Golf', 'golf'),
  ('Fitness', 'fitness'),
  ('Music', 'music'),
  ('Language', 'language')
on conflict (slug) do nothing;
