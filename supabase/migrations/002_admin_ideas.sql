-- The admin ideas board. Ideas are private and this repository is public, so ideas live only in the database, never in code.
-- The tables sit in a schema the Supabase API does not expose. The website reaches them through the two functions below,
-- which need the website's own key. Only the key's SHA-256 fingerprint is stored here.
create schema if not exists admin_ideas;
revoke all on schema admin_ideas from public,anon,authenticated;
create table if not exists admin_ideas.access (
  fingerprint text primary key check(fingerprint ~ '^[0-9a-f]{64}$'), created_at timestamptz not null default now()
);
create table if not exists admin_ideas.settings (
  id boolean primary key default true check(id),
  every_days integer not null default 7 check(every_days in (0,1,3,7,14,30)),
  per_round integer not null default 5 check(per_round in (3,5,10)),
  focus text not null default '' check(length(focus)<=500),
  asked_at timestamptz, last_round_at timestamptz, last_check_at timestamptz
);
insert into admin_ideas.settings default values on conflict do nothing;
create table if not exists admin_ideas.ideas (
  id integer generated always as identity primary key,
  title text not null check(length(title) between 3 and 140),
  area text not null default 'Other' check(area in ('Fix','Play','Learn','Festivals','Family','Community','Trust','Reach','Other')),
  horizon text not null default 'next' check(horizon in ('now','next','later')),
  rank numeric not null default 1000,
  impact text not null default 'medium' check(impact in ('high','medium','low')),
  effort text not null default 'medium' check(effort in ('small','medium','large')),
  problem text not null default '', proposal text not null default '', evidence text not null default '', care text not null default '',
  sources jsonb not null default '[]' check(jsonb_typeof(sources)='array'),
  status text not null default 'review' check(status in ('review','build','explore','question','hold','progress','done','abandoned')),
  waiting boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
comment on column admin_ideas.ideas.waiting is 'The owner did something Claude has not answered yet.';
create table if not exists admin_ideas.notes (
  id bigint generated always as identity primary key,
  idea_id integer not null references admin_ideas.ideas(id) on delete cascade,
  author text not null check(author in ('owner','claude')),
  choice text, body text not null default '' check(length(body)<=4000), created_at timestamptz not null default now()
);
create index if not exists notes_idea_idx on admin_ideas.notes(idea_id);
alter table admin_ideas.access enable row level security;
alter table admin_ideas.settings enable row level security;
alter table admin_ideas.ideas enable row level security;
alter table admin_ideas.notes enable row level security;
revoke all on all tables in schema admin_ideas from public,anon,authenticated;

-- A check runs once a day, a little earlier or later each time, so a round counts as due from half a day before.
create or replace function admin_ideas.round_due() returns boolean language sql stable set search_path='' as $$
  select s.asked_at is not null or (s.every_days>0 and (s.last_round_at is null or now()>=s.last_round_at+make_interval(days=>s.every_days)-interval '12 hours')) from admin_ideas.settings s
$$;
create or replace function admin_ideas.board() returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object(
    'settings',(select jsonb_build_object('everyDays',s.every_days,'perRound',s.per_round,'focus',s.focus,'askedAt',s.asked_at,'lastRoundAt',s.last_round_at,'lastCheckAt',s.last_check_at,
      'nextAt',case when s.every_days=0 then null else coalesce(s.last_round_at,now())+make_interval(days=>s.every_days) end) from admin_ideas.settings s),
    'ideas',coalesce((select jsonb_agg(to_jsonb(i)||jsonb_build_object('notes',coalesce((select jsonb_agg(jsonb_build_object('author',n.author,'choice',n.choice,'body',n.body,'at',n.created_at) order by n.id) from admin_ideas.notes n where n.idea_id=i.id),'[]'::jsonb))
      order by array_position(array['now','next','later'],i.horizon),i.rank,i.id) from admin_ideas.ideas i),'[]'::jsonb))
$$;
create or replace function admin_ideas.check_key(p_key text) returns void language plpgsql stable set search_path='' as $$
begin
  if p_key is null or not exists(select 1 from admin_ideas.access a where a.fingerprint=encode(sha256(convert_to(p_key,'UTF8')),'hex')) then
    raise exception 'not connected' using errcode='42501';
  end if;
end $$;

create or replace function public.admin_ideas_read(p_key text) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin perform admin_ideas.check_key(p_key); return admin_ideas.board(); end $$;

create or replace function public.admin_ideas_write(p_key text,p_change jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare v_action text:=p_change->>'action'; v_id integer; v_note text:=coalesce(p_change->>'note','');
begin
  perform admin_ideas.check_key(p_key);
  if v_action='decide' then
    if (p_change->>'status') not in ('review','build','explore','question','hold','abandoned') then raise exception 'bad status' using errcode='22023'; end if;
    update admin_ideas.ideas set status=p_change->>'status',waiting=true,updated_at=now() where id=(p_change->>'id')::integer returning id into v_id;
    if v_id is null then raise exception 'no such idea' using errcode='P0002'; end if;
    insert into admin_ideas.notes(idea_id,author,choice,body) values(v_id,'owner',p_change->>'status',v_note);
  elsif v_action='add' then
    insert into admin_ideas.ideas(title,problem,status,waiting,horizon,rank) values(p_change->>'title',v_note,'explore',true,'now',0) returning id into v_id;
    insert into admin_ideas.notes(idea_id,author,choice,body) values(v_id,'owner','explore','Added by you.');
  elsif v_action='settings' then
    update admin_ideas.settings set every_days=(p_change->>'everyDays')::integer,per_round=(p_change->>'perRound')::integer,focus=coalesce(p_change->>'focus','') where id;
  elsif v_action='ask' then
    update admin_ideas.settings set asked_at=now() where id;
  else raise exception 'bad action' using errcode='22023';
  end if;
  return admin_ideas.board();
end $$;
revoke all on all functions in schema admin_ideas from public,anon,authenticated;
revoke all on function public.admin_ideas_read(text),public.admin_ideas_write(text,jsonb) from public,authenticated;
grant execute on function public.admin_ideas_read(text),public.admin_ideas_write(text,jsonb) to anon;
