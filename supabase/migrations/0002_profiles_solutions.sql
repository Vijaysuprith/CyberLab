-- CyberCode 0002: public profiles, leaderboard, shared solutions, and hardening
-- (known-challenge whitelist, reserved names, per-user rate limits).

-- ---------------------------------------------------------------- challenge catalog
-- Only known challenges can receive submissions; points come from here, not from the browser.
create table public.challenge_catalog (
  slug text primary key check (slug ~ '^[a-z0-9-]{3,60}$'),
  side text not null check (side in ('attack', 'defence', 'forensics')),
  points int not null check (points between 0 and 1000)
);
alter table public.challenge_catalog enable row level security;
create policy "catalog readable" on public.challenge_catalog for select to authenticated using (true);
insert into public.challenge_catalog (slug, side, points) values
  ('brute-force-detector', 'defence', 200),
  ('salted-passwords', 'defence', 100),
  ('fix-sql-injection', 'defence', 150),
  ('sqli-login-bypass', 'attack', 100),
  ('dns-exfil-hunt', 'forensics', 200);

create or replace function public.record_submission(p_slug text, p_passed int, p_total int, p_failed text[] default '{}') returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if not exists (select 1 from challenge_catalog where slug = p_slug) then raise exception 'Unknown challenge'; end if;
  if p_total < 1 or p_total > 100 or p_passed < 0 or p_passed > p_total then raise exception 'Bad result'; end if;
  if (select count(*) from submissions where user_id = auth.uid() and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'Too many submissions; wait a minute';
  end if;
  insert into submissions (user_id, slug, passed, total, failed)
    values (auth.uid(), p_slug, p_passed, p_total, (select coalesce(array_agg(left(f, 200)), '{}') from unnest(p_failed[1:20]) f));
  if p_passed = p_total then
    insert into progress (user_id, slug) values (auth.uid(), p_slug) on conflict do nothing;
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- publishing a draft adds it to the catalog
create or replace function public.review_draft(p_id bigint, p_publish boolean, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d drafts;
begin
  perform public.require_role('admin');
  update drafts set status = case when p_publish then 'published'::draft_status else 'rejected'::draft_status end,
    review_note = nullif(left(coalesce(p_note, ''), 500), ''), updated_at = now()
    where id = p_id and status = 'in_review' returning * into d;
  if d.id is null then raise exception 'That draft is not waiting for review'; end if;
  if p_publish then
    insert into challenge_catalog (slug, side, points)
      values (d.slug, coalesce(nullif(d.content ->> 'side', ''), 'defence'), 100) on conflict (slug) do nothing;
  end if;
  perform public.audit(case when p_publish then 'draft.publish' else 'draft.reject' end, p_id::text, jsonb_build_object('note', p_note));
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------- reserved names
create function public.guard_profile_name() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.display_name := regexp_replace(trim(new.display_name), '\s+', ' ', 'g');
  if new.display_name ~* '(admin|moderator|cybercode|official|support|staff)' and new.role < 'admin' then
    if tg_op = 'INSERT' then
      new.display_name := 'learner-' || left(new.id::text, 4);
    else
      raise exception 'That name is reserved. Pick another display name.';
    end if;
  end if;
  return new;
end $$;
create trigger profiles_name_guard before insert or update of display_name on public.profiles
  for each row execute function public.guard_profile_name();

-- ---------------------------------------------------------------- rate limits for posting
create function public.rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int; lim int; win interval; who uuid;
begin
  if tg_table_name = 'comments' then lim := 6; win := interval '1 minute'; who := new.author_id;
    select count(*) into n from comments where author_id = who and created_at > now() - win;
  elsif tg_table_name = 'proposals' then lim := 3; win := interval '1 hour'; who := new.author_id;
    select count(*) into n from proposals where author_id = who and created_at > now() - win;
  elsif tg_table_name = 'reports' then lim := 10; win := interval '1 hour'; who := new.reporter;
    select count(*) into n from reports where reporter = who and created_at > now() - win;
  elsif tg_table_name = 'solutions' then lim := 10; win := interval '1 hour'; who := new.user_id;
    select count(*) into n from solutions where user_id = who and created_at > now() - win;
  else return new; end if;
  if n >= lim then raise exception 'Slow down: you can post % of these per %', lim, win; end if;
  return new;
end $$;
create trigger comments_rate before insert on public.comments for each row execute function public.rate_limit();
create trigger proposals_rate before insert on public.proposals for each row execute function public.rate_limit();
create trigger reports_rate before insert on public.reports for each row execute function public.rate_limit();

-- ---------------------------------------------------------------- shared solutions
create function public.has_solved(p_slug text) returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from progress where user_id = auth.uid() and slug = p_slug) $$;

create table public.solutions (
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  slug text not null references public.challenge_catalog (slug),
  language text not null default 'python' check (language in ('python', 'text', 'sql', 'bash')),
  code text not null check (char_length(code) between 1 and 20000),
  explanation text not null default '' check (char_length(explanation) <= 3000),
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, slug)
);
create trigger solutions_rate before insert on public.solutions for each row execute function public.rate_limit();

create table public.solution_votes (
  author_id uuid not null,
  slug text not null,
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  primary key (author_id, slug, user_id),
  foreign key (author_id, slug) references public.solutions (user_id, slug) on delete cascade
);

alter table public.solutions enable row level security;
alter table public.solution_votes enable row level security;
-- solutions are spoilers: only people who solved the challenge (or developers+) can read them
create policy "solvers read solutions" on public.solutions for select to authenticated using (
  (not hidden or user_id = auth.uid() or public.is_at_least('admin'))
  and (user_id = auth.uid() or public.has_solved(slug) or public.is_at_least('developer')));
create policy "share after solving" on public.solutions for insert to authenticated with check (
  user_id = auth.uid() and not hidden and not public.is_muted() and public.has_solved(slug));
create policy "edit own solution" on public.solutions for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own solution" on public.solutions for delete to authenticated using (user_id = auth.uid());
create policy "votes readable" on public.solution_votes for select to authenticated using (true);
create policy "vote others as self" on public.solution_votes for insert to authenticated with check (
  user_id = auth.uid() and author_id <> auth.uid() and public.has_solved(slug));
create policy "unvote as self" on public.solution_votes for delete to authenticated using (user_id = auth.uid());

revoke all on public.challenge_catalog, public.solutions, public.solution_votes from anon, authenticated;
grant select on public.challenge_catalog, public.solutions, public.solution_votes to authenticated;
grant insert (slug, language, code, explanation) on public.solutions to authenticated;
grant update (language, code, explanation) on public.solutions to authenticated;
grant delete on public.solutions to authenticated;
grant insert (author_id, slug), delete on public.solution_votes to authenticated;

create function public.list_solutions(p_slug text) returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object(
    'can_read', public.has_solved(p_slug) or public.is_at_least('developer'),
    'count', (select count(*) from solutions where slug = p_slug and not hidden),
    'items', coalesce((select jsonb_agg(x order by (x ->> 'votes')::int desc, x ->> 'created_at') from (
      select jsonb_build_object('user_id', s.user_id, 'name', p.display_name, 'role', p.role, 'language', s.language,
        'code', s.code, 'explanation', s.explanation, 'hidden', s.hidden, 'created_at', s.created_at,
        'votes', (select count(*) from solution_votes v where v.author_id = s.user_id and v.slug = s.slug),
        'voted', exists (select 1 from solution_votes v where v.author_id = s.user_id and v.slug = s.slug and v.user_id = auth.uid())) x
      from solutions s join profiles p on p.id = s.user_id where s.slug = p_slug) t), '[]'))
$$;
-- the count above is computed under row-level security, so non-solvers see 0; give them the real number
create function public.solution_count(p_slug text) returns int
language sql stable security definer set search_path = public
as $$ select count(*)::int from solutions where slug = p_slug and not hidden $$;

-- moderation and reports cover solutions too
alter table public.reports drop constraint reports_target_kind_check;
alter table public.reports add constraint reports_target_kind_check check (target_kind in ('message', 'comment', 'review', 'proposal', 'solution'));

create or replace function public.before_report() returns trigger
language plpgsql security definer set search_path = public as $$ begin
  if new.target_kind = 'message' then
    select body, author_id into new.snapshot, new.target_author from messages where id = new.target_id::bigint;
  elsif new.target_kind = 'comment' then
    select body, author_id into new.snapshot, new.target_author from comments where id = new.target_id::bigint;
  elsif new.target_kind = 'proposal' then
    select title || E'\n' || body, author_id into new.snapshot, new.target_author from proposals where id = new.target_id::bigint;
  elsif new.target_kind in ('review', 'solution') then
    if new.target_kind = 'review' then
      select body, user_id into new.snapshot, new.target_author from reviews
        where user_id = split_part(new.target_id, '/', 1)::uuid and slug = split_part(new.target_id, '/', 2);
    else
      select left(explanation || E'\n' || code, 2000), user_id into new.snapshot, new.target_author from solutions
        where user_id = split_part(new.target_id, '/', 1)::uuid and slug = split_part(new.target_id, '/', 2);
    end if;
  end if;
  if new.snapshot is null then raise exception 'Nothing to report'; end if;
  return new;
end $$;

create or replace function public.moderate(p_kind text, p_id text, p_hide boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_role('admin');
  if p_kind = 'message' then update messages set hidden = p_hide where id = p_id::bigint;
  elsif p_kind = 'comment' then update comments set hidden = p_hide where id = p_id::bigint;
  elsif p_kind = 'proposal' then update proposals set hidden = p_hide where id = p_id::bigint;
  elsif p_kind = 'review' then update reviews set hidden = p_hide
    where user_id = split_part(p_id, '/', 1)::uuid and slug = split_part(p_id, '/', 2);
  elsif p_kind = 'solution' then update solutions set hidden = p_hide
    where user_id = split_part(p_id, '/', 1)::uuid and slug = split_part(p_id, '/', 2);
  else raise exception 'Unknown content type %', p_kind; end if;
  perform public.audit(case when p_hide then 'content.hide' else 'content.unhide' end, p_kind || ':' || p_id);
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------- public profiles and leaderboard
create function public.points_of(p_user uuid) returns int
language sql stable security definer set search_path = public
as $$ select coalesce(sum(c.points), 0)::int from progress g join challenge_catalog c on c.slug = g.slug where g.user_id = p_user $$;

create function public.public_profile(p_id uuid) returns jsonb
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
    'solved', coalesce((select jsonb_agg(jsonb_build_object('slug', g.slug, 'at', g.solved_at, 'side', c.side) order by g.solved_at desc)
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

create function public.leaderboard(p_college text default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  return coalesce((select jsonb_agg(x order by (x ->> 'points')::int desc, x ->> 'last' asc) from (
    select jsonb_build_object('id', p.id, 'name', p.display_name, 'college', p.college, 'role', p.role,
      'points', sum(c.points), 'solved', count(*), 'last', max(g.solved_at)) x
    from progress g join challenge_catalog c on c.slug = g.slug join profiles p on p.id = g.user_id
    where p_college is null or p.college ilike '%' || p_college || '%'
    group by p.id order by sum(c.points) desc, max(g.solved_at) limit 100) t), '[]');
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
