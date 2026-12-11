-- 0010: security fixes from the 7 Dec 2026 review.
-- Run once in the Supabase SQL editor, after 0009. Safe to run on a database that already has data.
--
-- 1. Reports: the snapshot is taken with the reporter's own permissions, so you can only report (and read back)
--    content you can already see. Before this, reporting a random message id copied a private DM, a hidden post
--    or someone's solution into a report the reporter could read.
-- 2. audit(): only other database functions can write to the audit log; members can no longer call it directly.
-- 3. Smaller fixes: challenge channels only for real challenges, muted members cannot edit posts, adopted ideas
--    cannot be reopened, look-alike letters cannot fake a reserved name, developers see stats for their own
--    challenges only, and new tables and functions are never open to signed-out visitors by default.

-- ---------------------------------------------------------------- 1. report snapshots
-- SECURITY INVOKER: the lookups below run under row-level security as the reporter, so a row they cannot read
-- is simply not found and the report is refused with "Nothing to report".
create or replace function public.before_report() returns trigger
language plpgsql security invoker set search_path = public as $$ begin
  if new.target_kind = 'message' then
    select body, author_id into new.snapshot, new.target_author from messages where id = new.target_id::bigint;
  elsif new.target_kind = 'comment' then
    select body, author_id into new.snapshot, new.target_author from comments where id = new.target_id::bigint;
  elsif new.target_kind = 'proposal' then
    select title || E'\n' || body, author_id into new.snapshot, new.target_author from proposals where id = new.target_id::bigint;
  elsif new.target_kind = 'review' then
    select body, user_id into new.snapshot, new.target_author from reviews
      where user_id = split_part(new.target_id, '/', 1)::uuid and slug = split_part(new.target_id, '/', 2);
  elsif new.target_kind = 'solution' then
    select left(explanation || E'\n' || code, 2000), user_id into new.snapshot, new.target_author from solutions
      where user_id = split_part(new.target_id, '/', 1)::uuid and slug = split_part(new.target_id, '/', 2);
  end if;
  if new.snapshot is null then raise exception 'Nothing to report'; end if;
  return new;
exception
  when invalid_text_representation then raise exception 'Nothing to report';
end $$;

-- ---------------------------------------------------------------- 2. audit log writes
-- SECURITY INVOKER plus a role check: called from a SECURITY DEFINER function, current_user is the function
-- owner and the insert works; called straight from the app, current_user is anon/authenticated and it is refused.
-- This keeps working even when a later migration re-runs "grant execute on all functions ... to authenticated".
create or replace function public.audit(action text, target text, detail jsonb default '{}') returns void
language plpgsql security invoker set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated') then raise exception 'The audit log is written by the platform only'; end if;
  insert into audit_log (actor, action, target, detail) values (auth.uid(), action, target, detail);
end $$;

-- ---------------------------------------------------------------- 3a. challenge channels only for real challenges
-- The app shows built-in challenge titles from its own content; the stored title is used only for challenges
-- published from the in-app editor, so it comes from the published draft, not from the caller.
create or replace function public.challenge_channel(p_slug text, p_title text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cid bigint; t text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if not exists (select 1 from challenge_catalog where slug = p_slug) then raise exception 'Unknown challenge'; end if;
  select d.title into t from challenge_catalog c join drafts d on d.id = c.draft_id where c.slug = p_slug;
  t := coalesce(t, nullif(regexp_replace(left(coalesce(p_title, ''), 80), '[^[:alnum:][:space:]&(),.:''/+-]', '', 'g'), ''), p_slug);
  insert into channels (kind, key, title) values ('challenge', 'challenge:' || p_slug, t)
    on conflict (key) do nothing;
  select id into cid from channels where key = 'challenge:' || p_slug;
  return jsonb_build_object('id', cid);
end $$;

-- ---------------------------------------------------------------- 3b. muted members cannot edit posts
drop policy "edit own review" on public.reviews;
create policy "edit own review" on public.reviews for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and not public.is_muted());
drop policy "edit own open proposal" on public.proposals;
create policy "edit own open proposal" on public.proposals for update to authenticated
  using (author_id = auth.uid() and status = 'open') with check (author_id = auth.uid() and status = 'open' and not public.is_muted());
drop policy "edit own solution" on public.solutions;
create policy "edit own solution" on public.solutions for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and not public.is_muted());

-- ---------------------------------------------------------------- 3c. adopted ideas stay adopted
create or replace function public.set_proposal_status(p_id bigint, p_status public.proposal_status, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cur public.proposal_status;
begin
  perform public.require_role('developer');
  if p_status = 'adopted' then raise exception 'Use adopt_proposal to adopt'; end if;
  select status into cur from proposals where id = p_id for update;
  if cur is null then raise exception 'No such proposal'; end if;
  if cur = 'adopted' then raise exception 'This idea is already adopted; its draft carries on from here'; end if;
  update proposals set status = p_status, decision_note = nullif(left(coalesce(p_note, ''), 500), '') where id = p_id;
  perform public.audit('proposal.' || p_status, p_id::text, jsonb_build_object('note', p_note));
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------- 3d. reserved names: fold look-alike letters
-- Maps Cyrillic and Greek letters that look Latin, common number/symbol swaps, and drops invisible characters,
-- then checks the reserved words on the folded name. The name people see is kept as typed.
create or replace function public.fold_name(n text) returns text
language sql immutable set search_path = public as $$
  select translate(
    regexp_replace(lower(coalesce(n, '')), '[­​-‏⁠-⁤﻿̀-ͯ]', '', 'g'),
    'аеорсухкмтвнііјѕԁɑοαρτνκιυεϲ0134578@$!|',
    'aeopcyxkmtbhiijsdaoaptvkiuecoieastbasil')
$$;

create or replace function public.guard_profile_name() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.display_name := regexp_replace(trim(new.display_name), '\s+', ' ', 'g');
  if public.fold_name(new.display_name) ~ '(admin|moderator|cybercode|skilldeck|official|support|staff)' and new.role < 'admin' then
    if tg_op = 'INSERT' then
      new.display_name := 'learner-' || left(new.id::text, 4);
    else
      raise exception 'That name is reserved. Pick another display name.';
    end if;
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------- 3e. developers see stats for their own challenges
-- Admins and above still see every challenge. A developer's own challenges are the ones published from their drafts.
create or replace function public.challenge_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare everything boolean;
begin
  perform public.require_role('developer');
  everything := public.is_at_least('admin');
  return coalesce((select jsonb_object_agg(slug, jsonb_build_object(
      'attempts', attempts, 'people', people, 'solvers', solvers,
      'solve_rate', case when people > 0 then round(100.0 * solvers / people) else 0 end,
      'most_failed', (select f from submissions s2, unnest(s2.failed) f where s2.slug = st.slug group by f order by count(*) desc limit 1),
      'rating', (select round(avg(rating), 1) from reviews r where r.slug = st.slug and not r.hidden),
      'reviews', (select count(*) from reviews r where r.slug = st.slug and not r.hidden)))
    from (select slug, count(*) attempts, count(distinct user_id) people,
            count(distinct user_id) filter (where passed = total and total > 0) solvers
          from submissions s
          where everything or exists (select 1 from challenge_catalog c join drafts d on d.id = c.draft_id
                                      where c.slug = s.slug and d.author_id = auth.uid())
          group by slug) st), '{}');
end $$;

-- ---------------------------------------------------------------- 3f. safe defaults for future migrations
-- Supabase grants new tables and functions to anon by default. Every migration so far revokes that by hand;
-- this makes it the default, so a future migration that forgets cannot expose anything to signed-out visitors.
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke execute on functions from public, anon;

-- function privileges, as in every migration; audit() refuses direct calls by itself (see above)
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
grant execute on function public.published_challenges() to anon;
revoke execute on function public.audit(text, text, jsonb) from authenticated;
