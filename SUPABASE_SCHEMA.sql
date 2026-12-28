-- IMPORTANT: This V4.4 frontend uses the schema already created in your Supabase project:
-- public.user_roles(user_id, role)
-- public.tournaments(id, title, mode, slots, starts_at, rules)
-- public.tournament_registrations(id, tournament_id, user_id, player_name)
-- public.tournament_room_secrets(tournament_id, room_id, room_password)
--
-- Do NOT run the old V4.3 schema from this file over your live project.
-- The frontend expects your existing RLS policies to protect admin writes,
-- self-registration, and room-secret reads by registered players/admins.


-- ARENA X V4.6: add separate game-mode category (Full Map / CS / Lone Wolf)
alter table public.tournaments add column if not exists game_mode text not null default 'Full Map';
alter table public.tournaments drop constraint if exists tournaments_game_mode_check;
alter table public.tournaments add constraint tournaments_game_mode_check check (game_mode in ('Full Map','CS','Lone Wolf'));
