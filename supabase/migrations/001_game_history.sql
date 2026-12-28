-- Optional archival for a Node deployment. Server-only writes; no public client access.
create table if not exists public.game_profiles (
  id uuid primary key, display_name text not null, created_at timestamptz not null default now()
);
create table if not exists public.game_sessions (
  id uuid primary key, game_key text not null, room_code text not null,
  title text not null, started_at timestamptz not null, finished_at timestamptz not null
);
create table if not exists public.game_results (
  session_id uuid not null references public.game_sessions(id),
  player_id uuid not null references public.game_profiles(id), points integer not null check(points >= 0),
  awards jsonb not null default '[]', marked_count integer not null check(marked_count >= 0),
  primary key(session_id,player_id)
);
create index if not exists game_results_player_idx on public.game_results(player_id);
alter table public.game_profiles enable row level security;
alter table public.game_sessions enable row level security;
alter table public.game_results enable row level security;
revoke all on public.game_profiles,public.game_sessions,public.game_results from public,anon,authenticated;
grant select,insert,update on public.game_profiles,public.game_sessions,public.game_results to service_role;
create or replace function public.archive_game(payload jsonb) returns void language plpgsql security invoker set search_path = '' as $$
declare s jsonb := payload->'session'; r jsonb;
begin
  insert into public.game_sessions(id,game_key,room_code,title,started_at,finished_at)
  values((s->>'id')::uuid,s->>'game_key',s->>'room_code',s->>'title',(s->>'started_at')::timestamptz,(s->>'finished_at')::timestamptz)
  on conflict(id) do nothing;
  for r in select value from jsonb_array_elements(payload->'results') loop
    insert into public.game_profiles(id,display_name) values((r->>'player_id')::uuid,r->>'display_name')
      on conflict(id) do update set display_name=excluded.display_name;
    insert into public.game_results(session_id,player_id,points,awards,marked_count)
      values((s->>'id')::uuid,(r->>'player_id')::uuid,(r->>'points')::integer,r->'awards',(r->>'marked_count')::integer)
      on conflict(session_id,player_id) do nothing;
  end loop;
end $$;
revoke all on function public.archive_game(jsonb) from public,anon,authenticated;
grant execute on function public.archive_game(jsonb) to service_role;
