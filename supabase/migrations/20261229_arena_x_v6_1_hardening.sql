begin;

-- Team ownership and capacity are enforced in the database, not only in the browser.
create or replace function public.add_team_owner_membership()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
  insert into public.team_members(team_id,user_id,role)
  values(new.id,new.owner_id,'owner')
  on conflict(team_id,user_id) do nothing;
  return new;
end;
$$;
drop trigger if exists teams_add_owner_membership on public.teams;
create trigger teams_add_owner_membership after insert on public.teams
for each row execute function public.add_team_owner_membership();

create or replace function public.enforce_team_member_limit()
returns trigger language plpgsql set search_path=''
as $$
declare member_total integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.team_id::text,0));
  select count(*) into member_total from public.team_members where team_id=new.team_id;
  if member_total >= 4 then
    raise exception 'This team already has the maximum of 4 members.';
  end if;
  return new;
end;
$$;
drop trigger if exists team_member_limit_guard on public.team_members;
create trigger team_member_limit_guard before insert on public.team_members
for each row execute function public.enforce_team_member_limit();

create or replace function public.join_team(p_team_id uuid)
returns void language plpgsql security definer set search_path=''
as $$
declare current_user_id uuid := auth.uid();
begin
  if current_user_id is null then raise exception 'Sign in to join a team.'; end if;
  if not exists(select 1 from public.teams where id=p_team_id) then raise exception 'Team not found.'; end if;
  if exists(select 1 from public.team_members where team_id=p_team_id and user_id=current_user_id) then
    raise exception 'You are already a member of this team.';
  end if;
  insert into public.team_members(team_id,user_id,role) values(p_team_id,current_user_id,'member');
end;
$$;

create or replace function public.leave_team(p_team_id uuid)
returns void language plpgsql security definer set search_path=''
as $$
declare current_user_id uuid := auth.uid();
begin
  if current_user_id is null then raise exception 'Sign in first.'; end if;
  if exists(select 1 from public.teams where id=p_team_id and owner_id=current_user_id) then
    raise exception 'Team owners must delete the team or transfer ownership before leaving.';
  end if;
  delete from public.team_members where team_id=p_team_id and user_id=current_user_id;
  if not found then raise exception 'You are not a member of this team.'; end if;
end;
$$;

revoke all on function public.join_team(uuid) from public, anon;
revoke all on function public.leave_team(uuid) from public, anon;
grant execute on function public.join_team(uuid) to authenticated;
grant execute on function public.leave_team(uuid) to authenticated;

-- Prevent full tournaments, cancelled events and started events from accepting registrations.
create or replace function public.guard_tournament_registration()
returns trigger language plpgsql set search_path=''
as $$
declare event_row public.tournaments%rowtype; registration_total integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.tournament_id::text,1));
  select * into event_row from public.tournaments where id=new.tournament_id for update;
  if not found then raise exception 'Tournament not found.'; end if;
  if coalesce(event_row.status,'active') <> 'active' then raise exception 'This tournament is cancelled.'; end if;
  if event_row.starts_at <= now() then raise exception 'Registration has closed for this tournament.'; end if;
  select count(*) into registration_total from public.tournament_registrations where tournament_id=new.tournament_id;
  if registration_total >= event_row.slots then raise exception 'This tournament is full.'; end if;
  return new;
end;
$$;
drop trigger if exists tournament_registration_guard on public.tournament_registrations;
create trigger tournament_registration_guard before insert on public.tournament_registrations
for each row execute function public.guard_tournament_registration();

-- Notify administrators when a player registers.
create or replace function public.notify_admin_new_registration()
returns trigger language plpgsql security definer set search_path=''
as $$
declare admin_row record; event_title text;
begin
  select title into event_title from public.tournaments where id=new.tournament_id;
  for admin_row in select user_id from public.user_roles where role='admin' loop
    insert into public.player_notifications(user_id,message)
    values(admin_row.user_id,'New registration: '||new.player_name||' joined '||coalesce(event_title,'a tournament')||'.');
  end loop;
  return new;
end;
$$;
drop trigger if exists notify_admin_registration on public.tournament_registrations;
create trigger notify_admin_registration after insert on public.tournament_registrations
for each row execute function public.notify_admin_new_registration();

-- Do not send duplicate result alerts for an upsert that changes nothing.
create or replace function public.notify_result_player()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
  if tg_op='UPDATE'
     and old.placement is not distinct from new.placement
     and old.kills is not distinct from new.kills
     and old.coins_awarded is not distinct from new.coins_awarded then
    return new;
  end if;
  insert into public.player_notifications(user_id,message)
  values(new.user_id,'Your match result is ready: placement #'||new.placement||', '||new.kills||' kills and '||new.coins_awarded||' coins awarded.');
  return new;
end;
$$;

-- Notify only when the room credentials actually change.
create or replace function public.notify_room_update()
returns trigger language plpgsql security definer set search_path=''
as $$
declare rec record;
begin
  if tg_op='UPDATE'
     and old.room_id is not distinct from new.room_id
     and old.room_password is not distinct from new.room_password then
    return new;
  end if;
  for rec in select user_id from public.tournament_registrations where tournament_id=new.tournament_id loop
    insert into public.player_notifications(user_id,message)
    values(rec.user_id,'Room ID and password have been updated for your registered match.');
  end loop;
  return new;
end;
$$;

-- Explicitly restrict security-definer RPCs to signed-in users.
revoke all on function public.get_leaderboard() from public, anon;
grant execute on function public.get_leaderboard() to authenticated;
revoke all on function public.add_team_owner_membership() from public, anon, authenticated;
revoke all on function public.notify_admin_new_registration() from public, anon, authenticated;
revoke all on function public.notify_result_player() from public, anon, authenticated;
revoke all on function public.notify_room_update() from public, anon, authenticated;

-- Validate tournament formats at the database boundary.
create or replace function public.validate_tournament_format()
returns trigger language plpgsql set search_path=''
as $$
begin
  if new.game_mode not in ('Full Map','CS','Lone Wolf') then
    raise exception 'Unsupported game mode.';
  end if;
  if (new.game_mode='Full Map' and new.slots<>48)
     or (new.game_mode='CS' and new.slots not in (2,4,8))
     or (new.game_mode='Lone Wolf' and new.slots not in (2,4)) then
    raise exception 'Slot count does not match the selected game mode.';
  end if;
  if new.prize_pool < 0 or new.prize_pool > 1000000 then
    raise exception 'Prize pool must be between 0 and 1,000,000 coins.';
  end if;
  return new;
end;
$$;
drop trigger if exists tournament_format_guard on public.tournaments;
create trigger tournament_format_guard before insert or update on public.tournaments
for each row execute function public.validate_tournament_format();

-- Registration receipt is persisted for the player as well as the organiser alert.
create or replace function public.notify_admin_new_registration()
returns trigger language plpgsql security definer set search_path=''
as $$
declare admin_row record; event_title text;
begin
  select title into event_title from public.tournaments where id=new.tournament_id;
  insert into public.player_notifications(user_id,message)
  values(new.user_id,'Registration confirmed for '||coalesce(event_title,'your tournament')||'.');
  for admin_row in select user_id from public.user_roles where role='admin' loop
    insert into public.player_notifications(user_id,message)
    values(admin_row.user_id,'New registration: '||new.player_name||' joined '||coalesce(event_title,'a tournament')||'.');
  end loop;
  return new;
end;
$$;
-- Notifications are only markable as read; clients cannot rewrite message/owner fields.
revoke update on table public.player_notifications from authenticated;
grant update(read_at) on table public.player_notifications to authenticated;

commit;