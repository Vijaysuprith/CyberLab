-- SkillDeck 0014: following other members, and public achievement cards.
-- Run once in the Supabase SQL editor, after 0013. Safe to run on a database that already has data.
--
-- 1. Follows: a member can follow another member. Counts and lists are read through functions; nobody writes the
--    table directly.
-- 2. achievement_card(p_user): the little a shared achievement card needs (name, photo, join date and the slugs
--    and dates of solved challenges), readable while signed out, so whoever opens a card shared on LinkedIn can
--    check it against SkillDeck's records. It returns nothing else from the profile.

-- ---------------------------------------------------------------- 1. follows
create table if not exists public.follows (
  follower uuid not null references public.profiles (id) on delete cascade,
  followee uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, followee),
  check (follower <> followee)
);
create index if not exists follows_followee on public.follows (followee);
alter table public.follows enable row level security;
revoke all on public.follows from public, anon, authenticated;

create or replace function public.follow(p_user uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if p_user = auth.uid() then raise exception 'You cannot follow yourself'; end if;
  if not exists (select 1 from profiles where id = p_user) then raise exception 'No such member'; end if;
  if (select count(*) from follows where follower = auth.uid() and created_at > now() - interval '1 minute') >= 30 then
    raise exception 'Too many follows; wait a minute';
  end if;
  insert into follows (follower, followee) values (auth.uid(), p_user) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.unfollow(p_user uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  delete from follows where follower = auth.uid() and followee = p_user;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.follow_info(p_user uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'followers', (select count(*) from follows where followee = p_user),
    'following', (select count(*) from follows where follower = p_user),
    'i_follow', exists (select 1 from follows where follower = auth.uid() and followee = p_user),
    'follows_me', exists (select 1 from follows where follower = p_user and followee = auth.uid()))
$$;

-- p_kind: 'followers' (who follows p_user) or 'following' (whom p_user follows); newest first, at most 200
create or replace function public.list_follows(p_user uuid, p_kind text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if p_kind not in ('followers', 'following') then raise exception 'Kind must be followers or following'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'display_name', p.display_name, 'college', p.college,
      'tagline', p.tagline) order by f.created_at desc)
    from (select * from follows f0
          where (p_kind = 'followers' and f0.followee = p_user) or (p_kind = 'following' and f0.follower = p_user)
          order by f0.created_at desc limit 200) f
    join profiles p on p.id = case when p_kind = 'followers' then f.follower else f.followee end), '[]');
end $$;

-- ---------------------------------------------------------------- 2. achievement cards
create or replace function public.achievement_card(p_user uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', p.id, 'display_name', p.display_name, 'avatar', p.avatar, 'created_at', p.created_at,
    'solved', coalesce((select jsonb_agg(jsonb_build_object('slug', g.slug, 'at', g.solved_at, 'domain', c.domain) order by g.solved_at)
      from progress g join challenge_catalog c on c.slug = g.slug where g.user_id = p.id), '[]'))
  from profiles p where p.id = p_user
$$;

revoke execute on function public.follow(uuid), public.unfollow(uuid), public.follow_info(uuid),
  public.list_follows(uuid, text), public.achievement_card(uuid) from public, anon;
grant execute on function public.follow(uuid), public.unfollow(uuid), public.follow_info(uuid),
  public.list_follows(uuid, text), public.achievement_card(uuid) to authenticated;
grant execute on function public.achievement_card(uuid) to anon;
