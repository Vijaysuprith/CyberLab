-- SkillDeck 0009: the in-app challenge editor.
-- Developers write a whole challenge in the dashboard (lesson, task, hints, industry, editorial, starter, tests
-- and solution). The database checks every section is there, and the browser runs the same check as
-- `npm run check`: the solution passes every test and the starter fails at least one. A draft can be sent for
-- review only with a passing check of its current code, and an admin can publish only after running the check
-- themselves. Published challenges are served to everyone without the solution.
--
-- Limitation until the server judge exists (roadmap Phase 4): the check runs in the browser and its result is
-- reported by the browser, so it is a safety net for honest mistakes, not proof. That is why the publishing
-- admin has to run it again on their own machine.

alter table public.drafts add column checked jsonb;
alter table public.drafts add column published_at timestamptz;
alter table public.challenge_catalog add column draft_id bigint references public.drafts (id) on delete set null;

-- Published drafts used to be readable by every member, solution included. Now only the author and admins read
-- draft rows; everyone else gets published challenges through published_challenges(), which leaves the solution out.
drop policy "drafts readable" on public.drafts;
create policy "drafts readable" on public.drafts for select to authenticated
  using (author_id = auth.uid() or public.is_at_least('admin'));

-- ---------------------------------------------------------------- validation
create function public.text_list_ok(j jsonb, lo int, hi int, maxlen int) returns boolean
language sql immutable set search_path = public as $$
  select coalesce(jsonb_typeof(j) = 'array' and jsonb_array_length(j) between lo and hi
    and not exists (select 1 from jsonb_array_elements(j) e
      where jsonb_typeof(e) <> 'string' or char_length(trim(e #>> '{}')) = 0 or char_length(e #>> '{}') > maxlen), false)
$$;

create function public.safe_url(u text) returns boolean language sql immutable as $$
  select coalesce(u ~ '^https://[^\s"''<>\\]+$' and char_length(u) <= 500, false)
$$;

create function public.draft_code_hash(c jsonb) returns text language sql immutable as $$
  select md5(coalesce(c ->> 'starter', '') || chr(31) || coalesce(c ->> 'tests', '') || chr(31) || coalesce(c ->> 'solution', ''))
$$;

-- every problem that stops a draft from going to review or being published, in plain words
create function public.draft_problems(p_slug text, p_draft bigint, c jsonb) returns text[]
language plpgsql stable security definer set search_path = public as $$
declare
  p text[] := '{}';
  dom text := c ->> 'domain';
  sides text[] := case c ->> 'domain' when 'cyber' then array['attack', 'defence', 'forensics']
    when 'data' then array['analysis', 'ml'] when 'dsa' then array['ds', 'algo'] else '{}'::text[] end;
  e jsonb;
begin
  if coalesce(p_slug, '') !~ '^[a-z0-9-]{3,60}$' then p := p || 'Slug: 3 to 60 lowercase letters, digits and dashes'::text; end if;
  if exists (select 1 from challenge_catalog k where k.slug = p_slug and k.draft_id is distinct from p_draft) then
    p := p || 'Slug: already used by another challenge, pick a new one'::text;
  end if;
  if octet_length(c::text) > 200000 then p := p || 'Size: keep the whole challenge under 200 KB'::text; end if;
  if dom is null or dom not in ('cyber', 'data', 'dsa') then p := p || 'Field: choose Cybersecurity, Data Science & ML or DSA'::text; end if;
  if not (coalesce(c ->> 'side', '') = any (sides)) then p := p || 'Side: pick one that belongs to the field'::text; end if;
  if char_length(trim(coalesce(c ->> 'track', ''))) not between 2 and 60 then p := p || 'Track: pick a track'::text; end if;
  if coalesce(c ->> 'level', '') not in ('Easy', 'Medium', 'Hard') then p := p || 'Level: Easy, Medium or Hard'::text; end if;
  if not coalesce((c ->> 'minutes') ~ '^\d{1,3}$' and (c ->> 'minutes')::int between 5 and 120, false) then
    p := p || 'Minutes: an estimate between 5 and 120'::text;
  end if;
  if char_length(trim(coalesce(c ->> 'summary', ''))) not between 20 and 300 then p := p || 'Summary: one sentence, 20 to 300 characters'::text; end if;
  if not public.text_list_ok(c -> 'lesson', 1, 6, 2000) then p := p || 'Lesson: 1 to 6 paragraphs'::text; end if;
  if not public.text_list_ok(c #> '{hood,text}', 1, 6, 2000) then p := p || 'Under the hood: 1 to 6 paragraphs'::text; end if;
  if not public.text_list_ok(c #> '{task,statement}', 1, 6, 2000) then p := p || 'Task: 1 to 6 paragraphs saying what to write'::text; end if;
  if char_length(coalesce(c #>> '{task,example}', '')) > 3000 then p := p || 'Task example: under 3000 characters'::text; end if;
  if not public.text_list_ok(c #> '{task,rules}', 1, 10, 500) then p := p || 'Rules: 1 to 10 rules'::text; end if;
  if not public.text_list_ok(c -> 'hints', 3, 3, 1500) then p := p || 'Hints: exactly 3, from a nudge to nearly the answer'::text; end if;
  if char_length(trim(coalesce(c #>> '{flip,title}', ''))) not between 3 and 80 or not public.text_list_ok(c #> '{flip,points}', 2, 6, 600) then
    p := p || 'Flip side or pitfalls: a title and 2 to 6 points'::text;
  end if;
  if not public.text_list_ok(c #> '{industry,tools}', 1, 10, 60) then p := p || 'In industry: 1 to 10 tools'::text; end if;
  if not coalesce(jsonb_typeof(c #> '{industry,refs}') = 'array' and jsonb_array_length(c #> '{industry,refs}') between 1 and 8, false) then
    p := p || 'In industry: 1 to 8 links to read more'::text;
  else
    for e in select * from jsonb_array_elements(c #> '{industry,refs}') loop
      if char_length(trim(coalesce(e ->> 'label', ''))) not between 2 and 120 or not public.safe_url(e ->> 'url') then
        p := p || 'In industry: every link needs a label and an https:// address'::text; exit;
      end if;
    end loop;
  end if;
  if jsonb_typeof(c #> '{industry,incidents}') = 'array' then
    if jsonb_array_length(c #> '{industry,incidents}') > 5 then p := p || 'In industry: at most 5 incidents'::text; end if;
    for e in select * from jsonb_array_elements(c #> '{industry,incidents}') loop
      if char_length(trim(coalesce(e ->> 'name', ''))) not between 2 and 120 or char_length(trim(coalesce(e ->> 'year', ''))) not between 4 and 12
         or char_length(trim(coalesce(e ->> 'text', ''))) not between 10 and 800
         or (coalesce(e ->> 'url', '') <> '' and not public.safe_url(e ->> 'url')) then
        p := p || 'In industry: each incident needs a name, a year, what happened, and an https:// source if linked'::text; exit;
      end if;
    end loop;
  end if;
  if not public.text_list_ok(c -> 'editorial', 1, 6, 2000) then p := p || 'Editorial: 1 to 6 paragraphs'::text; end if;
  if char_length(trim(coalesce(c ->> 'starter', ''))) = 0 or char_length(c ->> 'starter') > 60000 then p := p || 'Starter code: needed, under 60 000 characters'::text; end if;
  if char_length(trim(coalesce(c ->> 'solution', ''))) = 0 or char_length(c ->> 'solution') > 60000 then p := p || 'Solution: needed, under 60 000 characters'::text; end if;
  if coalesce(c ->> 'tests', '') !~ '__t\(' or char_length(c ->> 'tests') > 60000 then p := p || 'Tests: call __t("name", fn, hidden) for each test'::text; end if;
  return p;
end $$;

-- a passing check of exactly the code the draft holds now (and, for publishing, run by an admin)
create function public.draft_check_ok(d public.drafts, need_admin boolean) returns boolean
language sql stable set search_path = public as $$
  select coalesce((d.checked ->> 'ok')::boolean, false)
     and d.checked ->> 'hash' = public.draft_code_hash(d.content)
     and (not need_admin or (d.checked ->> 'by_role') in ('admin', 'super_admin', 'owner'))
$$;

-- the browser reports the result of running the solution and the starter against the tests
create function public.record_draft_check(p_id bigint, p_ok boolean, p_detail jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = public as $$
declare d drafts; r public.app_role := public.my_role();
begin
  perform public.require_role('developer');
  select * into d from drafts where id = p_id for update;
  if d.id is null then raise exception 'No such draft'; end if;
  if not (d.author_id = auth.uid() or r >= 'admin') then raise exception 'Only the author or an admin can check this draft' using errcode = '42501'; end if;
  if octet_length(coalesce(p_detail, '{}')::text) > 4000 then p_detail := '{}'; end if;
  update drafts set checked = jsonb_build_object('ok', p_ok, 'detail', coalesce(p_detail, '{}'), 'hash', public.draft_code_hash(d.content),
    'by', auth.uid(), 'by_role', r, 'at', now()) where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------- workflow
create or replace function public.submit_draft(p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d drafts; probs text[];
begin
  perform public.require_role('developer');
  select * into d from drafts where id = p_id and author_id = auth.uid() and status in ('draft', 'rejected') for update;
  if d.id is null then raise exception 'Only your own draft can be sent for review'; end if;
  probs := public.draft_problems(d.slug, d.id, d.content);
  if cardinality(probs) > 0 then raise exception 'Fix these first: %', array_to_string(probs, '; '); end if;
  if not public.draft_check_ok(d, false) then
    raise exception 'Run the checks first: the solution must pass every test and the starter must fail at least one';
  end if;
  update drafts set status = 'in_review', updated_at = now() where id = p_id;
  perform public.audit('draft.submit', p_id::text);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.review_draft(p_id bigint, p_publish boolean, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d drafts; probs text[];
begin
  perform public.require_role('admin');
  select * into d from drafts where id = p_id and status = 'in_review' for update;
  if d.id is null then raise exception 'That draft is not waiting for review'; end if;
  if p_publish then
    probs := public.draft_problems(d.slug, d.id, d.content);
    if cardinality(probs) > 0 then raise exception 'Cannot publish: %', array_to_string(probs, '; '); end if;
    if not public.draft_check_ok(d, true) then
      raise exception 'Run the checks yourself before publishing: the solution must pass every test and the starter must fail one';
    end if;
    insert into challenge_catalog (slug, side, points, domain, draft_id)
      values (d.slug, d.content ->> 'side', case d.content ->> 'level' when 'Easy' then 100 when 'Medium' then 200 else 300 end,
              d.content ->> 'domain', d.id)
      on conflict (slug) do update set side = excluded.side, points = excluded.points, domain = excluded.domain
      where challenge_catalog.draft_id = excluded.draft_id;
  elsif char_length(trim(coalesce(p_note, ''))) < 5 then
    raise exception 'Tell the author what to change';
  end if;
  update drafts set status = case when p_publish then 'published'::draft_status else 'rejected'::draft_status end,
    review_note = nullif(left(coalesce(p_note, ''), 500), ''), updated_at = now(),
    published_at = case when p_publish then now() else published_at end
    where id = d.id;
  perform public.audit(case when p_publish then 'draft.publish' else 'draft.reject' end, p_id::text, jsonb_build_object('slug', d.slug, 'note', p_note));
  return jsonb_build_object('ok', true);
end $$;

-- take a published challenge down; it goes back to its author to fix. Solves and points already earned stay.
create function public.unpublish_draft(p_id bigint, p_note text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d drafts;
begin
  perform public.require_role('admin');
  if char_length(trim(coalesce(p_note, ''))) < 5 then raise exception 'Say why it is being taken down'; end if;
  update drafts set status = 'rejected', review_note = left(p_note, 500), updated_at = now()
    where id = p_id and status = 'published' returning * into d;
  if d.id is null then raise exception 'That challenge is not published'; end if;
  perform public.audit('draft.unpublish', p_id::text, jsonb_build_object('slug', d.slug, 'note', p_note));
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------- reads
create or replace function public.my_drafts() returns jsonb language sql stable set search_path = public as $$
  select coalesce(jsonb_agg(to_jsonb(d) || jsonb_build_object('author', p.display_name,
      'credit', (select pp.display_name from proposals pr join profiles pp on pp.id = pr.author_id where pr.id = d.proposal_id),
      'problems', to_jsonb(public.draft_problems(d.slug, d.id, d.content)),
      'check_current', public.draft_check_ok(d, false)) order by d.updated_at desc), '[]')
  from drafts d join profiles p on p.id = d.author_id
  where d.author_id = auth.uid() or (public.is_at_least('admin') and d.status in ('in_review', 'published'))
$$;

-- an idea page shows which draft adopted it and how far it got (draft rows are private now)
create function public.draft_brief(p_id bigint) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', d.id, 'slug', d.slug, 'status', d.status) from drafts d where d.id = p_id
$$;

create or replace function public.get_proposal(p_id bigint) returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object(
    'id', pr.id, 'title', pr.title, 'body', pr.body, 'example', pr.example, 'side', pr.side, 'track', pr.track,
    'status', pr.status, 'decision_note', pr.decision_note, 'hidden', pr.hidden, 'created_at', pr.created_at,
    'author', p.display_name, 'author_id', pr.author_id,
    'draft', public.draft_brief(pr.adopted_draft),
    'votes', (select count(*) from proposal_votes v where v.proposal_id = pr.id),
    'voted', exists (select 1 from proposal_votes v where v.proposal_id = pr.id and v.user_id = auth.uid()),
    'comments', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'body', c.body, 'author', cp.display_name,
        'role', cp.role, 'author_id', c.author_id, 'hidden', c.hidden, 'created_at', c.created_at) order by c.id)
      from comments c join profiles cp on cp.id = c.author_id
      where c.target_kind = 'proposal' and c.target_id = pr.id::text), '[]'))
  from proposals pr join profiles p on p.id = pr.author_id where pr.id = p_id
$$;

-- every published community challenge, for everyone (signed in or not), without the solution
create function public.published_challenges() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'slug', d.slug, 'title', d.title,
      'author', p.display_name, 'author_id', d.author_id, 'published_at', d.published_at,
      'credit', (select pp.display_name from proposals pr join profiles pp on pp.id = pr.author_id where pr.id = d.proposal_id),
      'content', d.content - 'solution' - 'scenario' - 'credit') order by d.published_at, d.id), '[]')
  from drafts d join profiles p on p.id = d.author_id
  where d.status = 'published'
$$;

-- the reference solution, once you have solved it (or wrote it, or are an admin)
create function public.community_solution(p_slug text) returns text
language sql stable security definer set search_path = public as $$
  select d.content ->> 'solution' from drafts d
  where d.slug = p_slug and d.status = 'published' and auth.uid() is not null
    and (d.author_id = auth.uid() or public.is_at_least('admin')
         or exists (select 1 from progress g where g.user_id = auth.uid() and g.slug = p_slug))
$$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
grant execute on function public.published_challenges() to anon;
