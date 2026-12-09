-- SkillDeck 0007: Owner dashboard, role rules for the Owner, and interest in the two new plans
-- (Industry Projects and Team Up). Run after 0006, as a separate run.
--
-- Who can change whose role after this migration:
--   owner        -> anyone except the owner role itself: creates and removes super admins and admins
--   super admin  -> admins, developers and students (not other super admins)
--   admin        -> developers and students
--   nobody       -> their own role, or anyone into or out of the owner role (that is done in SQL only)

-- ---------------------------------------------------------------- the first super admin becomes the owner
do $$
declare first_super uuid;
begin
  if not exists (select 1 from public.profiles where role = 'owner') then
    select id into first_super from public.profiles where role = 'super_admin' order by created_at limit 1;
    if first_super is not null then
      update public.profiles set role = 'owner' where id = first_super;
      insert into public.audit_log (actor, action, target, detail)
        values (null, 'role.change', first_super::text, '{"from": "super_admin", "to": "owner", "by": "migration 0007"}');
    end if;
  end if;
end $$;

-- ---------------------------------------------------------------- role changes
create or replace function public.set_user_role(p_target uuid, p_role public.app_role) returns jsonb
language plpgsql security definer set search_path = public as $$
declare old public.app_role; me public.app_role := public.my_role();
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if p_target = auth.uid() then raise exception 'You cannot change your own role'; end if;
  if me is null or me < 'admin' then raise exception 'Only admins can change roles' using errcode = '42501'; end if;
  select role into old from profiles where id = p_target for update;
  if old is null then raise exception 'No such user'; end if;
  if p_role = 'owner' or old = 'owner' then
    raise exception 'The owner role can only be changed in the database' using errcode = '42501';
  end if;
  if (p_role = 'super_admin' or old = 'super_admin') and me <> 'owner' then
    raise exception 'Only the owner can create, change or remove super admins' using errcode = '42501';
  end if;
  if (p_role >= 'admin' or old >= 'admin') and me < 'super_admin' then
    raise exception 'Only a super admin can create, change or remove admins' using errcode = '42501';
  end if;
  update profiles set role = p_role where id = p_target;
  if p_role = 'developer' then
    update developer_applications set status = 'approved', decided_by = auth.uid() where user_id = p_target and status = 'pending';
  end if;
  perform public.audit('role.change', p_target::text, jsonb_build_object('from', old, 'to', p_role));
  return jsonb_build_object('ok', true, 'from', old, 'to', p_role);
end $$;

create or replace function public.mute_user(p_target uuid, p_minutes int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare tr public.app_role; me public.app_role := public.my_role();
begin
  perform public.require_role('admin');
  if p_target = auth.uid() then raise exception 'You cannot mute yourself'; end if;
  select role into tr from profiles where id = p_target;
  if tr is null then raise exception 'No such user'; end if;
  if tr = 'owner' then raise exception 'The owner cannot be muted'; end if;
  if tr = 'super_admin' and me <> 'owner' then raise exception 'Only the owner can mute a super admin'; end if;
  if tr = 'admin' and me < 'super_admin' then raise exception 'Only a super admin can mute an admin'; end if;
  update profiles set muted_until = case when p_minutes > 0 then now() + make_interval(mins => p_minutes) end where id = p_target;
  perform public.audit(case when p_minutes > 0 then 'user.mute' else 'user.unmute' end, p_target::text, jsonb_build_object('minutes', p_minutes));
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------- interest in the new plans
-- Members can say they want Industry Projects (premium) and Team Up (free with premium extras),
-- and which job role they would pick. One row per member per feature. Only the owner sees totals.
create table public.feature_interest (
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  feature text not null check (feature in ('industry_projects', 'team_up')),
  role_pick text check (role_pick in ('software-developer', 'backend-developer', 'data-analyst', 'ml-engineer',
    'soc-analyst', 'forensics-investigator', 'penetration-tester', 'cloud-engineer', 'devops-engineer')),
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  primary key (user_id, feature)
);
alter table public.feature_interest enable row level security;
create policy "own feature interest" on public.feature_interest for select to authenticated using (user_id = auth.uid());
create policy "register own feature interest" on public.feature_interest for insert to authenticated with check (user_id = auth.uid());
create policy "change own feature interest" on public.feature_interest for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "withdraw own feature interest" on public.feature_interest for delete to authenticated using (user_id = auth.uid());
revoke all on public.feature_interest from anon, authenticated;
grant select, delete on public.feature_interest to authenticated;
grant insert (feature, role_pick, note), update (role_pick, note) on public.feature_interest to authenticated;

create function public.my_feature_interest() returns jsonb language sql stable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('feature', feature, 'role_pick', role_pick, 'note', note)), '[]')
  from feature_interest where user_id = auth.uid()
$$;

-- ---------------------------------------------------------------- owner dashboard
create function public.owner_overview() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.require_role('owner');
  return jsonb_build_object(
    'members', (select count(*) from profiles),
    'roles', (select coalesce(jsonb_object_agg(role, n), '{}') from (select role, count(*) n from profiles group by role) r),
    'new_7d', (select count(*) from profiles where created_at > now() - interval '7 days'),
    'new_30d', (select count(*) from profiles where created_at > now() - interval '30 days'),
    'signups_12w', coalesce((select jsonb_agg(jsonb_build_object('week', w, 'n', n) order by w) from
        (select date_trunc('week', created_at)::date w, count(*) n from profiles
         where created_at > now() - interval '12 weeks' group by 1) x), '[]'),
    'active_1d', (select count(distinct user_id) from submissions where created_at > now() - interval '1 day'),
    'active_7d', (select count(distinct user_id) from submissions where created_at > now() - interval '7 days'),
    'active_30d', (select count(distinct user_id) from submissions where created_at > now() - interval '30 days'),
    'submissions_30d', (select count(*) from submissions where created_at > now() - interval '30 days'),
    'solves_by_field', (select coalesce(jsonb_object_agg(domain, n), '{}') from
        (select c.domain, count(*) n from progress g join challenge_catalog c on c.slug = g.slug group by c.domain) f),
    'top_colleges', coalesce((select jsonb_agg(jsonb_build_object('college', college, 'n', n) order by n desc, college) from
        (select college, count(*) n from profiles where coalesce(trim(college), '') <> '' group by college order by count(*) desc, college limit 8) c), '[]'),
    'community', jsonb_build_object(
        'ideas', (select count(*) from proposals where not hidden),
        'ideas_adopted', (select count(*) from proposals where status = 'adopted'),
        'messages_30d', (select count(*) from messages where created_at > now() - interval '30 days'),
        'solutions', (select count(*) from solutions),
        'reviews', (select count(*) from reviews where not hidden),
        'open_reports', (select count(*) from reports where status = 'open')),
    'plan_interest', jsonb_build_object(
        'pro', (select count(*) from plan_interest where plan = 'pro'),
        'campus', (select count(*) from plan_interest where plan = 'campus'),
        'industry_projects', (select count(*) from feature_interest where feature = 'industry_projects'),
        'team_up', (select count(*) from feature_interest where feature = 'team_up')),
    'role_picks', (select coalesce(jsonb_object_agg(role_pick, n), '{}') from
        (select role_pick, count(*) n from feature_interest where role_pick is not null group by role_pick) r),
    'interest_notes', coalesce((select jsonb_agg(jsonb_build_object('plan', plan, 'note', note, 'name', name, 'college', college, 'at', at) order by at desc) from (
        select i.plan, i.note, p.display_name name, p.college, i.created_at at
          from plan_interest i join profiles p on p.id = i.user_id where i.note <> ''
        union all
        select f.feature, f.note, p.display_name, p.college, f.created_at
          from feature_interest f join profiles p on p.id = f.user_id where f.note <> ''
        order by 5 desc limit 30) n), '[]'),
    'team', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.display_name, 'role', p.role,
        'last_action', (select max(created_at) from audit_log a where a.actor = p.id),
        'actions_30d', (select count(*) from audit_log a where a.actor = p.id and a.created_at > now() - interval '30 days'))
        order by p.role desc, p.display_name)
      from profiles p where p.role >= 'developer'), '[]'));
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
