-- SkillDeck 0013: the Cloud Computing field goes live, and the Premium console.
-- Run once in the Supabase SQL editor, after 0012. Safe to run on a database that already has data.
--
-- 1. Cloud: the 8 cloud challenges join the catalog (so solves count for points) and each cloud track gets a
--    study room.
-- 2. Premium: a subscriptions table with one row per member who has a plan. Until payments exist, the owner
--    and super admins grant Pro or Campus from the dashboard (Subscribers tab), with an optional end date.
--    Razorpay can later write the same row (source = 'razorpay'). Members read only their own plan.
-- 3. Setting `premium_gate`: when true, Skill Quests and Industry Projects ask for an active plan. Off by default
--    (free in beta). The content itself ships with the site, so this is a members' feature switch, not a lock.

-- ---------------------------------------------------------------- 1. Cloud field
insert into public.challenge_catalog (slug, side, points, domain) values
  ('cloud-iam-least-privilege', 'cloud', 100, 'cloud'),
  ('cloud-public-bucket', 'cloud', 100, 'cloud'),
  ('cloud-k8s-deployment', 'cloud', 200, 'cloud'),
  ('cloud-bill-estimate', 'cloud', 100, 'cloud'),
  ('cloud-security-group-audit', 'cloud', 100, 'cloud'),
  ('cloud-autoscale-decision', 'cloud', 200, 'cloud'),
  ('cloud-iac-drift', 'cloud', 200, 'cloud'),
  ('cloud-sla-math', 'cloud', 200, 'cloud')
on conflict (slug) do nothing;

insert into public.channels (kind, key, title) values
  ('track', 'track:identity-access', 'Identity & access'),
  ('track', 'track:infrastructure-as-code', 'Infrastructure as code'),
  ('track', 'track:cost-scale', 'Cost & scale'),
  ('track', 'track:networking-resilience', 'Networking & resilience')
on conflict (key) do nothing;

-- ---------------------------------------------------------------- 2. subscriptions
create table if not exists public.subscriptions (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  plan text not null check (plan in ('pro', 'campus')),
  status text not null default 'active' check (status in ('active', 'cancelled')),
  source text not null default 'manual' check (source in ('manual', 'razorpay')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  note text check (char_length(note) <= 300),
  granted_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.subscriptions enable row level security;
drop policy if exists "own subscription readable" on public.subscriptions;
create policy "own subscription readable" on public.subscriptions for select to authenticated using (user_id = auth.uid());
revoke all on public.subscriptions from public, anon, authenticated;
grant select on public.subscriptions to authenticated;

-- active = granted, not cancelled, and not past its end date
create or replace function public.has_premium() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from subscriptions s where s.user_id = auth.uid() and s.status = 'active'
    and (s.ends_at is null or s.ends_at > now()))
$$;

create or replace function public.my_plan() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('plan', s.plan, 'status', s.status, 'source', s.source,
      'starts_at', s.starts_at, 'ends_at', s.ends_at,
      'active', s.status = 'active' and (s.ends_at is null or s.ends_at > now()))
    from subscriptions s where s.user_id = auth.uid()), jsonb_build_object('plan', null, 'active', false))
$$;

create or replace function public.grant_plan(p_user uuid, p_plan text, p_ends_at timestamptz default null, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.require_role('super_admin');
  if p_plan not in ('pro', 'campus') then raise exception 'Plan must be pro or campus'; end if;
  if p_ends_at is not null and p_ends_at <= now() then raise exception 'The end date must be in the future'; end if;
  if not exists (select 1 from profiles where id = p_user) then raise exception 'No such member'; end if;
  insert into subscriptions (user_id, plan, status, source, starts_at, ends_at, note, granted_by, updated_at)
    values (p_user, p_plan, 'active', 'manual', now(), p_ends_at, nullif(left(coalesce(p_note, ''), 300), ''), auth.uid(), now())
  on conflict (user_id) do update set plan = excluded.plan, status = 'active', source = 'manual',
    starts_at = case when subscriptions.status = 'active' then subscriptions.starts_at else now() end,
    ends_at = excluded.ends_at, note = excluded.note, granted_by = excluded.granted_by, updated_at = now();
  perform public.audit('plan.grant', p_user::text, jsonb_build_object('plan', p_plan, 'ends_at', p_ends_at));
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.revoke_plan(p_user uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_role('super_admin');
  update subscriptions set status = 'cancelled', updated_at = now() where user_id = p_user and status = 'active';
  if not found then raise exception 'That member has no active plan'; end if;
  perform public.audit('plan.revoke', p_user::text, '{}');
  return jsonb_build_object('ok', true);
end $$;

-- subscribers (and, when searching, any member, so a plan can be granted to them)
create or replace function public.list_subscribers(p_query text default '') returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare q text := trim(coalesce(p_query, ''));
begin
  perform public.require_role('super_admin');
  return jsonb_build_object(
    'totals', (select jsonb_build_object(
        'active', count(*) filter (where a),
        'pro', count(*) filter (where a and plan = 'pro'),
        'campus', count(*) filter (where a and plan = 'campus'),
        'expiring', count(*) filter (where a and ends_at < now() + interval '7 days'),
        'ended', count(*) filter (where not a))
      from (select s.plan, s.ends_at, s.status = 'active' and (s.ends_at is null or s.ends_at > now()) a from subscriptions s) t),
    'gate', coalesce((select value from settings where key = 'premium_gate'), 'false'::jsonb),
    'members', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'display_name', p.display_name, 'college', p.college,
        'role', p.role, 'plan', s.plan, 'status', s.status, 'source', s.source, 'starts_at', s.starts_at, 'ends_at', s.ends_at,
        'note', s.note, 'granted_by', g.display_name,
        'active', coalesce(s.status = 'active' and (s.ends_at is null or s.ends_at > now()), false))
      order by (s.user_id is null), s.updated_at desc nulls last, p.display_name)
      from profiles p
      left join subscriptions s on s.user_id = p.id
      left join profiles g on g.id = s.granted_by
      where (q = '' and s.user_id is not null)
         or (q <> '' and (p.display_name ilike '%' || q || '%' or p.college ilike '%' || q || '%'))), '[]'));
end $$;

-- ---------------------------------------------------------------- 3. the premium_gate setting
create or replace function public.set_setting(p_key text, p_value jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_role('super_admin');
  if p_key not in ('chat_enabled', 'signups_enabled', 'daily_challenge', 'daily_challenge_data', 'announcement', 'premium_gate') then
    raise exception 'Unknown setting';
  end if;
  if p_key = 'premium_gate' and jsonb_typeof(p_value) <> 'boolean' then raise exception 'premium_gate is true or false'; end if;
  insert into settings (key, value, updated_at) values (p_key, p_value, now())
    on conflict (key) do update set value = excluded.value, updated_at = now();
  perform public.audit('setting.change', p_key, jsonb_build_object('value', p_value));
  return jsonb_build_object('ok', true);
end $$;

revoke execute on function public.has_premium(), public.my_plan(), public.grant_plan(uuid, text, timestamptz, text),
  public.revoke_plan(uuid), public.list_subscribers(text) from public, anon;
grant execute on function public.has_premium(), public.my_plan(), public.grant_plan(uuid, text, timestamptz, text),
  public.revoke_plan(uuid), public.list_subscribers(text) to authenticated;
