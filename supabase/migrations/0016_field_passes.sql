-- SkillDeck 0016: field passes (one subscription per field) and subscriber chat.
-- Run once in the Supabase SQL editor, after 0015. Safe to run on a database that already has data.
--
-- 1. Field passes: a member subscribes to any of the 4 fields (Security, Data & ML, DSA, Cloud), Rs 49 a month each,
--    5% off for 2 fields and 10% off for 3 or 4 (prices live in the app; nothing is charged yet). Until Razorpay is
--    connected, the owner and super admins give passes from the Subscribers tab. Plans given under 0013 become
--    passes for all 4 fields.
-- 2. The switch `premium_gate` ("Paid features on", off by default) decides whether these limits apply at all:
--    - Skill Quests and Industry Projects need the Security pass (checked in the app),
--    - the ordered course of a field needs that field's pass (checked in the app),
--    - chat: free members may post in challenge discussions and study rooms, up to 20 messages a day; direct
--      messages and the subscriber lounge of each field need a pass (checked here, in the database).
--    Admins and the team are never limited. Every challenge stays free for everyone.

-- ---------------------------------------------------------------- 1. field passes
create table if not exists public.subscription_fields (
  user_id uuid not null references public.profiles (id) on delete cascade,
  domain text not null check (domain in ('cyber', 'data', 'dsa', 'cloud')),
  status text not null default 'active' check (status in ('active', 'cancelled')),
  source text not null default 'manual' check (source in ('manual', 'razorpay')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  note text check (char_length(note) <= 300),
  granted_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (user_id, domain)
);
alter table public.subscription_fields enable row level security;
drop policy if exists "own passes readable" on public.subscription_fields;
create policy "own passes readable" on public.subscription_fields for select to authenticated using (user_id = auth.uid());
revoke all on public.subscription_fields from public, anon, authenticated;
grant select on public.subscription_fields to authenticated;

-- carry over plans given under 0013: an active Pro or Campus plan becomes all four passes
insert into public.subscription_fields (user_id, domain, status, source, starts_at, ends_at, note, granted_by, updated_at)
  select s.user_id, d.domain, s.status, s.source, s.starts_at, s.ends_at, s.note, s.granted_by, now()
  from public.subscriptions s cross join (values ('cyber'), ('data'), ('dsa'), ('cloud')) d(domain)
  where s.status = 'active' and (s.ends_at is null or s.ends_at > now())
on conflict (user_id, domain) do nothing;

create or replace function public.paid_on() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select value from settings where key = 'premium_gate') = 'true'::jsonb, false)
$$;

create or replace function public.has_field(p_domain text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from subscription_fields s where s.user_id = auth.uid() and s.domain = p_domain
    and s.status = 'active' and (s.ends_at is null or s.ends_at > now()))
$$;

create or replace function public.has_any_field() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from subscription_fields s where s.user_id = auth.uid()
    and s.status = 'active' and (s.ends_at is null or s.ends_at > now()))
$$;

-- kept from 0013 so older app versions still work: "has premium" now means "has at least one pass"
create or replace function public.has_premium() returns boolean
language sql stable security definer set search_path = public as $$ select public.has_any_field() $$;

drop function if exists public.my_plan();
create function public.my_plan() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'paid_on', public.paid_on(),
    'active', public.has_any_field(),
    'fields', coalesce((select jsonb_agg(jsonb_build_object('domain', s.domain, 'starts_at', s.starts_at, 'ends_at', s.ends_at,
        'source', s.source) order by s.domain)
      from subscription_fields s where s.user_id = auth.uid() and s.status = 'active' and (s.ends_at is null or s.ends_at > now())), '[]'))
$$;

drop function if exists public.grant_plan(uuid, text, timestamptz, text);
drop function if exists public.revoke_plan(uuid);

create or replace function public.grant_fields(p_user uuid, p_domains text[], p_ends_at timestamptz default null, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare d text;
begin
  perform public.require_role('super_admin');
  if p_domains is null or cardinality(p_domains) = 0 then raise exception 'Pick at least one field'; end if;
  foreach d in array p_domains loop
    if d not in ('cyber', 'data', 'dsa', 'cloud') then raise exception 'Unknown field %', d; end if;
  end loop;
  if p_ends_at is not null and p_ends_at <= now() then raise exception 'The end date must be in the future'; end if;
  if not exists (select 1 from profiles where id = p_user) then raise exception 'No such member'; end if;
  insert into subscription_fields (user_id, domain, status, source, starts_at, ends_at, note, granted_by, updated_at)
    select p_user, x, 'active', 'manual', now(), p_ends_at, nullif(left(coalesce(p_note, ''), 300), ''), auth.uid(), now()
    from unnest(p_domains) x
  on conflict (user_id, domain) do update set status = 'active', source = 'manual',
    starts_at = case when subscription_fields.status = 'active' and (subscription_fields.ends_at is null or subscription_fields.ends_at > now())
      then subscription_fields.starts_at else now() end,
    ends_at = excluded.ends_at, note = excluded.note, granted_by = excluded.granted_by, updated_at = now();
  perform public.audit('pass.grant', p_user::text, jsonb_build_object('fields', p_domains, 'ends_at', p_ends_at));
  return jsonb_build_object('ok', true);
end $$;

-- p_domains null: every pass the member has
create or replace function public.revoke_fields(p_user uuid, p_domains text[] default null) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_role('super_admin');
  update subscription_fields set status = 'cancelled', updated_at = now()
    where user_id = p_user and status = 'active' and (p_domains is null or domain = any (p_domains));
  if not found then raise exception 'That member has no active pass for that'; end if;
  perform public.audit('pass.revoke', p_user::text, jsonb_build_object('fields', p_domains));
  return jsonb_build_object('ok', true);
end $$;

drop function if exists public.list_subscribers(text);
create function public.list_subscribers(p_query text default '') returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare q text := trim(coalesce(p_query, ''));
begin
  perform public.require_role('super_admin');
  return jsonb_build_object(
    'totals', (select jsonb_build_object(
        'members', count(distinct user_id) filter (where a),
        'passes', count(*) filter (where a),
        'cyber', count(*) filter (where a and domain = 'cyber'),
        'data', count(*) filter (where a and domain = 'data'),
        'dsa', count(*) filter (where a and domain = 'dsa'),
        'cloud', count(*) filter (where a and domain = 'cloud'),
        'expiring', count(*) filter (where a and ends_at < now() + interval '7 days'))
      from (select user_id, domain, ends_at, status = 'active' and (ends_at is null or ends_at > now()) a from subscription_fields) t),
    'gate', coalesce((select value from settings where key = 'premium_gate'), 'false'::jsonb),
    'members', coalesce((select jsonb_agg(m order by (m ->> 'has')::boolean desc, m ->> 'updated' desc nulls last, m ->> 'display_name')
      from (select jsonb_build_object('id', p.id, 'display_name', p.display_name, 'college', p.college, 'role', p.role,
          'has', exists (select 1 from subscription_fields s where s.user_id = p.id),
          'updated', (select max(s.updated_at) from subscription_fields s where s.user_id = p.id),
          'fields', coalesce((select jsonb_agg(jsonb_build_object('domain', s.domain, 'starts_at', s.starts_at, 'ends_at', s.ends_at,
              'note', s.note, 'granted_by', g.display_name,
              'active', s.status = 'active' and (s.ends_at is null or s.ends_at > now())) order by s.domain)
            from subscription_fields s left join profiles g on g.id = s.granted_by where s.user_id = p.id), '[]')) m
        from profiles p
        where (q = '' and exists (select 1 from subscription_fields s where s.user_id = p.id))
           or (q <> '' and (p.display_name ilike '%' || q || '%' or p.college ilike '%' || q || '%'))) x), '[]'));
end $$;

-- ---------------------------------------------------------------- 2. subscriber chat
alter table public.channels drop constraint if exists channels_kind_check;
alter table public.channels add constraint channels_kind_check check (kind in ('challenge', 'track', 'dm', 'lounge'));
insert into public.channels (kind, key, title) values
  ('lounge', 'lounge:cyber', 'Security subscribers'),
  ('lounge', 'lounge:data', 'Data & ML subscribers'),
  ('lounge', 'lounge:dsa', 'DSA subscribers'),
  ('lounge', 'lounge:cloud', 'Cloud subscribers')
on conflict (key) do nothing;

-- a lounge is read only by that field's subscribers (and admins) while paid features are on
create or replace function public.can_read_channel(cid bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from channels c where c.id = cid and (
    (c.kind not in ('dm', 'lounge'))
    or (c.kind = 'dm' and public.is_member(cid))
    or (c.kind = 'lounge' and (not public.paid_on() or public.is_at_least('admin') or public.has_field(split_part(c.key, ':', 2))))))
$$;

create or replace function public.before_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare other uuid; k text; free boolean;
begin
  if public.setting('chat_enabled') = 'false'::jsonb and not public.is_at_least('admin') then
    raise exception 'Chat is turned off by the admins right now';
  end if;
  if (select count(*) from messages where author_id = new.author_id and created_at > now() - interval '1 minute') >= 10 then
    raise exception 'Slow down: at most 10 messages a minute';
  end if;
  select key into k from channels where id = new.channel_id;
  free := public.paid_on() and not public.is_at_least('developer') and not public.has_any_field();
  if free and k like 'dm:%' then raise exception 'Direct messages are for subscribers. Get a field pass to message members.'; end if;
  if free and (select count(*) from messages where author_id = new.author_id and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Free members can send 20 messages a day. A field pass gives unlimited chat.';
  end if;
  if k like 'dm:%' then
    select user_id into other from channel_members where channel_id = new.channel_id and user_id <> new.author_id limit 1;
    if exists (select 1 from blocks where (blocker = other and blocked = new.author_id) or (blocker = new.author_id and blocked = other)) then
      raise exception 'You cannot message this person';
    end if;
  end if;
  return new;
end $$;

create or replace function public.open_dm(p_other uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare k text; cid bigint; open_ boolean;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if p_other = auth.uid() then raise exception 'That is you'; end if;
  if public.paid_on() and not public.is_at_least('developer') and not public.has_any_field() then
    raise exception 'Direct messages are for subscribers. Get a field pass to message members.';
  end if;
  select dms_open into open_ from profiles where id = p_other;
  if open_ is null then raise exception 'No such user'; end if;
  if exists (select 1 from blocks where (blocker = p_other and blocked = auth.uid()) or (blocker = auth.uid() and blocked = p_other)) then
    raise exception 'You cannot message this person';
  end if;
  k := 'dm:' || least(auth.uid()::text, p_other::text) || ':' || greatest(auth.uid()::text, p_other::text);
  select id into cid from channels where key = k;
  if cid is null then
    if not open_ then raise exception 'This person has turned off direct messages'; end if;
    insert into channels (kind, key, title) values ('dm', k, 'Direct message') returning id into cid;
    insert into channel_members (channel_id, user_id) values (cid, auth.uid()), (cid, p_other);
  end if;
  return jsonb_build_object('id', cid);
end $$;

revoke execute on function public.paid_on(), public.has_field(text), public.has_any_field(), public.my_plan(),
  public.grant_fields(uuid, text[], timestamptz, text), public.revoke_fields(uuid, text[]), public.list_subscribers(text) from public, anon;
grant execute on function public.paid_on(), public.has_field(text), public.has_any_field(), public.my_plan(),
  public.grant_fields(uuid, text[], timestamptz, text), public.revoke_fields(uuid, text[]), public.list_subscribers(text) to authenticated;
