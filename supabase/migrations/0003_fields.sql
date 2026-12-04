-- SkillDeck 0003: several fields (cybersecurity, data science & ML, cloud) in one app.
-- Adds a domain to challenges and ideas, per-field leaderboards and study rooms,
-- and the Data Science & ML challenges to the catalog.

alter table public.challenge_catalog add column domain text not null default 'cyber'
  check (domain in ('cyber', 'data', 'cloud'));
alter table public.challenge_catalog drop constraint challenge_catalog_side_check;
alter table public.challenge_catalog add constraint challenge_catalog_side_check
  check (side in ('attack', 'defence', 'forensics', 'analysis', 'ml', 'cloud'));
insert into public.challenge_catalog (slug, side, points, domain) values
  ('ml-spam-filter', 'ml', 200, 'data'),
  ('data-clean-marks', 'analysis', 100, 'data'),
  ('data-outliers-iqr', 'analysis', 100, 'data'),
  ('data-region-summary', 'analysis', 150, 'data'),
  ('ml-precision-recall', 'ml', 100, 'data'),
  ('ml-gradient-descent', 'ml', 200, 'data');

alter table public.proposals add column domain text not null default 'cyber'
  check (domain in ('cyber', 'data', 'cloud'));
alter table public.proposals drop constraint proposals_side_check;
alter table public.proposals add constraint proposals_side_check
  check (side in ('attack', 'defence', 'forensics', 'analysis', 'ml', 'cloud'));
grant insert (domain) on public.proposals to authenticated;
grant update (domain) on public.proposals to authenticated;

insert into public.channels (kind, key, title) values
  ('track', 'track:data-wrangling', 'Data wrangling'),
  ('track', 'track:statistics', 'Statistics'),
  ('track', 'track:machine-learning', 'Machine learning'),
  ('track', 'track:cloud', 'Cloud computing')
on conflict (key) do nothing;

insert into public.settings (key, value) values ('daily_challenge_data', '"ml-spam-filter"') on conflict (key) do nothing;

create or replace function public.set_setting(p_key text, p_value jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_role('super_admin');
  if p_key not in ('chat_enabled', 'signups_enabled', 'daily_challenge', 'daily_challenge_data', 'announcement') then
    raise exception 'Unknown setting';
  end if;
  insert into settings (key, value, updated_at) values (p_key, p_value, now())
    on conflict (key) do update set value = excluded.value, updated_at = now();
  perform public.audit('setting.change', p_key, jsonb_build_object('value', p_value));
  return jsonb_build_object('ok', true);
end $$;

-- ideas: filter by field
drop function public.list_proposals(text);
create function public.list_proposals(p_status text default null, p_domain text default null) returns jsonb
language sql stable set search_path = public as $$
  select coalesce(jsonb_agg(x order by (x ->> 'votes')::int desc, x ->> 'created_at' desc), '[]') from (
    select jsonb_build_object(
      'id', pr.id, 'title', pr.title, 'side', pr.side, 'track', pr.track, 'status', pr.status, 'domain', pr.domain,
      'author', p.display_name, 'author_id', pr.author_id, 'created_at', pr.created_at, 'hidden', pr.hidden,
      'votes', (select count(*) from proposal_votes v where v.proposal_id = pr.id),
      'voted', exists (select 1 from proposal_votes v where v.proposal_id = pr.id and v.user_id = auth.uid()),
      'comments', (select count(*) from comments c where c.target_kind = 'proposal' and c.target_id = pr.id::text and not c.hidden)) x
    from proposals pr join profiles p on p.id = pr.author_id
    where (p_status is null or pr.status::text = p_status) and (p_domain is null or pr.domain = p_domain)) s
$$;

-- leaderboard per field (null = all fields)
drop function public.leaderboard(text);
create function public.leaderboard(p_college text default null, p_domain text default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  return coalesce((select jsonb_agg(x order by (x ->> 'points')::int desc, x ->> 'last' asc) from (
    select jsonb_build_object('id', p.id, 'name', p.display_name, 'college', p.college, 'role', p.role,
      'points', sum(c.points), 'solved', count(*), 'last', max(g.solved_at)) x
    from progress g join challenge_catalog c on c.slug = g.slug join profiles p on p.id = g.user_id
    where (p_college is null or p.college ilike '%' || p_college || '%') and (p_domain is null or c.domain = p_domain)
    group by p.id order by sum(c.points) desc, max(g.solved_at) limit 100) t), '[]');
end $$;

-- profile: each solve carries its field
create or replace function public.public_profile(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare pts int;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  pts := public.points_of(p_id);
  return (select jsonb_build_object(
    'id', p.id, 'display_name', p.display_name, 'college', p.college, 'role', p.role, 'created_at', p.created_at,
    'dms_open', p.dms_open,
    'points', pts,
    'rank', 1 + (select count(*) from profiles q where public.points_of(q.id) > pts),
    'members', (select count(*) from profiles),
    'solved', coalesce((select jsonb_agg(jsonb_build_object('slug', g.slug, 'at', g.solved_at, 'side', c.side, 'domain', c.domain, 'points', c.points) order by g.solved_at desc)
        from progress g join challenge_catalog c on c.slug = g.slug where g.user_id = p.id), '[]'),
    'days', coalesce((select jsonb_agg(distinct (g.solved_at at time zone 'Asia/Kolkata')::date) from progress g where g.user_id = p.id), '[]'),
    'attempts', (select count(*) from submissions where user_id = p.id),
    'reviews', (select count(*) from reviews where user_id = p.id and not hidden),
    'chat_messages', (select count(*) from messages m join channels c on c.id = m.channel_id where m.author_id = p.id and c.kind <> 'dm' and not m.hidden),
    'ideas', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'title', title, 'status', status) order by created_at desc)
        from proposals where author_id = p.id and not hidden), '[]'),
    'solutions_shared', (select count(*) from solutions where user_id = p.id and not hidden),
    'solution_votes', (select count(*) from solution_votes where author_id = p.id))
  from profiles p where p.id = p_id);
end $$;

-- the new name is reserved for staff too
create or replace function public.guard_profile_name() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.display_name := regexp_replace(trim(new.display_name), '\s+', ' ', 'g');
  if new.display_name ~* '(admin|moderator|cybercode|skilldeck|official|support|staff)' and new.role < 'admin' then
    if tg_op = 'INSERT' then
      new.display_name := 'learner-' || left(new.id::text, 4);
    else
      raise exception 'That name is reserved. Pick another display name.';
    end if;
  end if;
  return new;
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
