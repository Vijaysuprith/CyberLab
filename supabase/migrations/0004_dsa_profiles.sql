-- SkillDeck 0004: the Data Structures & Algorithms field, richer profiles
-- (photo, tagline, about, interests, GitHub and LinkedIn) and interest in paid plans.

-- ---------------------------------------------------------------- DSA field
alter table public.challenge_catalog drop constraint challenge_catalog_domain_check;
alter table public.challenge_catalog add constraint challenge_catalog_domain_check check (domain in ('cyber', 'data', 'dsa', 'cloud'));
alter table public.challenge_catalog drop constraint challenge_catalog_side_check;
alter table public.challenge_catalog add constraint challenge_catalog_side_check
  check (side in ('attack', 'defence', 'forensics', 'analysis', 'ml', 'ds', 'algo', 'cloud'));
insert into public.challenge_catalog (slug, side, points, domain) values
  ('dsa-two-sum', 'ds', 100, 'dsa'),
  ('dsa-valid-brackets', 'ds', 100, 'dsa'),
  ('dsa-binary-search', 'algo', 100, 'dsa'),
  ('dsa-merge-intervals', 'algo', 200, 'dsa'),
  ('dsa-longest-unique-substring', 'algo', 200, 'dsa'),
  ('dsa-grid-shortest-path', 'algo', 200, 'dsa'),
  ('dsa-network-dijkstra', 'algo', 300, 'dsa'),
  ('dsa-coin-change', 'algo', 200, 'dsa')
on conflict (slug) do nothing;

alter table public.proposals drop constraint proposals_domain_check;
alter table public.proposals add constraint proposals_domain_check check (domain in ('cyber', 'data', 'dsa', 'cloud'));
alter table public.proposals drop constraint proposals_side_check;
alter table public.proposals add constraint proposals_side_check
  check (side in ('attack', 'defence', 'forensics', 'analysis', 'ml', 'ds', 'algo', 'cloud'));

insert into public.channels (kind, key, title) values
  ('track', 'track:arrays-hashing', 'Arrays & hashing'),
  ('track', 'track:stacks-queues', 'Stacks & queues'),
  ('track', 'track:searching-sorting', 'Searching & sorting'),
  ('track', 'track:graphs', 'Graphs'),
  ('track', 'track:dynamic-programming', 'Dynamic programming')
on conflict (key) do nothing;

-- ---------------------------------------------------------------- richer profiles
-- avatar: a small picture resized in the browser (data:image/png|jpeg|webp, about 10-40 KB)
-- or the https picture Google or GitHub gives at sign-up. SVG is refused (it can carry script).
-- check constraints cannot hold subqueries, so the interests rule lives in a function
create function public.interests_ok(x text[]) returns boolean language sql immutable set search_path = public as $$
  select cardinality(x) <= 8 and not exists (select 1 from unnest(x) t where char_length(t) > 30 or t ~ '[<>]')
$$;

alter table public.profiles
  add column avatar text check (avatar is null or (char_length(avatar) <= 60000 and (
    avatar ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$'
    or avatar ~ '^https://(lh[0-9]\.googleusercontent\.com|avatars\.githubusercontent\.com)/[A-Za-z0-9._~/?&=%:-]+$'))),
  add column tagline text check (char_length(tagline) <= 80),
  add column bio text check (char_length(bio) <= 500),
  add column interests text[] not null default '{}' check (public.interests_ok(interests)),
  add column github text check (github ~ '^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$'),
  add column linkedin text check (linkedin ~ '^[A-Za-z0-9-]{3,100}$');
grant update (avatar, tagline, bio, interests, github, linkedin) on public.profiles to authenticated;

-- tidy text fields on save
create function public.tidy_profile() returns trigger
language plpgsql set search_path = public as $$
begin
  new.tagline := nullif(regexp_replace(trim(coalesce(new.tagline, '')), '\s+', ' ', 'g'), '');
  new.bio := nullif(trim(coalesce(new.bio, '')), '');
  new.interests := coalesce((select array_agg(distinct t) from (
    select lower(regexp_replace(trim(x), '\s+', ' ', 'g')) t from unnest(new.interests) x) s where t <> ''), '{}');
  return new;
end $$;
create trigger profiles_tidy before insert or update of tagline, bio, interests on public.profiles
  for each row execute function public.tidy_profile();

-- new accounts from Google or GitHub start with that account's picture
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public
as $$
declare name text; pic text;
begin
  if coalesce((select value from settings where key = 'signups_enabled'), 'true'::jsonb) = 'false'::jsonb then
    raise exception 'Sign-ups are closed right now';
  end if;
  name := left(trim(coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1), '')), 40);
  if char_length(name) < 2 then name := 'learner-' || left(new.id::text, 4); end if;
  pic := coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture');
  if pic is null or char_length(pic) > 500
    or pic !~ '^https://(lh[0-9]\.googleusercontent\.com|avatars\.githubusercontent\.com)/[A-Za-z0-9._~/?&=%:-]+$' then
    pic := null;
  end if;
  insert into profiles (id, display_name, avatar) values (new.id, name, pic);
  return new;
end $$;

create or replace function public.get_me() returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object(
    'id', p.id, 'display_name', p.display_name, 'college', p.college, 'role', p.role,
    'muted_until', p.muted_until, 'dms_open', p.dms_open,
    'avatar', p.avatar, 'tagline', p.tagline, 'bio', p.bio, 'interests', to_jsonb(p.interests),
    'github', p.github, 'linkedin', p.linkedin,
    'application', (select to_jsonb(a) - 'user_id' from developer_applications a where a.user_id = p.id),
    'solved', coalesce((select jsonb_agg(slug) from progress where user_id = p.id), '[]'))
  from profiles p where p.id = auth.uid()
$$;

create or replace function public.public_profile(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare pts int;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  pts := public.points_of(p_id);
  return (select jsonb_build_object(
    'id', p.id, 'display_name', p.display_name, 'college', p.college, 'role', p.role, 'created_at', p.created_at,
    'dms_open', p.dms_open,
    'avatar', p.avatar, 'tagline', p.tagline, 'bio', p.bio, 'interests', to_jsonb(p.interests),
    'github', p.github, 'linkedin', p.linkedin,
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

create or replace function public.leaderboard(p_college text default null, p_domain text default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  return coalesce((select jsonb_agg(x order by (x ->> 'points')::int desc, x ->> 'last' asc) from (
    select jsonb_build_object('id', p.id, 'name', p.display_name, 'college', p.college, 'role', p.role,
      'avatar', p.avatar, 'tagline', p.tagline,
      'points', sum(c.points), 'solved', count(*), 'last', max(g.solved_at)) x
    from progress g join challenge_catalog c on c.slug = g.slug join profiles p on p.id = g.user_id
    where (p_college is null or p.college ilike '%' || p_college || '%') and (p_domain is null or c.domain = p_domain)
    group by p.id order by sum(c.points) desc, max(g.solved_at) limit 100) t), '[]');
end $$;

-- ---------------------------------------------------------------- interest in paid plans
-- Payments are not live yet. Members can say which plan they would want; super admins see the totals.
create table public.plan_interest (
  user_id uuid primary key references public.profiles (id) on delete cascade default auth.uid(),
  plan text not null check (plan in ('pro', 'campus')),
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now()
);
alter table public.plan_interest enable row level security;
create policy "own interest" on public.plan_interest for select to authenticated using (user_id = auth.uid());
create policy "register own interest" on public.plan_interest for insert to authenticated with check (user_id = auth.uid());
create policy "change own interest" on public.plan_interest for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "withdraw own interest" on public.plan_interest for delete to authenticated using (user_id = auth.uid());
revoke all on public.plan_interest from anon, authenticated;
grant select, delete on public.plan_interest to authenticated;
grant insert (plan, note), update (plan, note) on public.plan_interest to authenticated;

create function public.my_plan_interest() returns jsonb language sql stable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('plan', plan, 'note', note)), '[]') from plan_interest where user_id = auth.uid()
$$;

create function public.plan_interest_summary() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.require_role('super_admin');
  return jsonb_build_object(
    'pro', (select count(*) from plan_interest where plan = 'pro'),
    'campus', (select count(*) from plan_interest where plan = 'campus'),
    'notes', coalesce((select jsonb_agg(jsonb_build_object('plan', i.plan, 'note', i.note, 'name', p.display_name, 'college', p.college, 'at', i.created_at) order by i.created_at desc)
      from plan_interest i join profiles p on p.id = i.user_id where i.note <> ''), '[]'));
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
