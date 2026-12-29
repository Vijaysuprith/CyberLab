-- SkillDeck 0010: build planned challenges in the editor, and two more kinds there (lab and investigate).
--
-- 1. Planned slugs. Migration 0005 put every row of src/content/plan.ts in the catalog, so the editor refused
--    them as "already used". Rows that are planned but not built yet are now marked `planned`; a developer can
--    start a draft with that slug, as long as it stays in the same field. Publishing the draft claims the row
--    (draft_id set, planned cleared). drafts.slug is unique, so only one developer can claim a slug.
-- 2. Kinds. A draft says its kind: code and patch (as before), lab (a simulated target written in Python inside
--    the tests, attacked from the learner's script, all in the browser) and investigate (a CSV of evidence and
--    1 to 6 questions). Investigate answers stay in the database: published_challenges() leaves them out and
--    check_answers() marks a learner's answers without revealing them.
-- Safe to run once after 0009.

alter table public.challenge_catalog add column if not exists planned boolean not null default false;

-- plan.ts rows with no built challenge on 2026-12-29 (generated from the source; content batches keep building
-- from this list, so a batch skips any slug claimed_plan_slugs() returns)
update public.challenge_catalog set planned = true where draft_id is null and slug in (
  'cyber-sigma-matcher', 'cyber-dga-detect', 'cyber-log-normalise', 'cyber-alert-dedup', 'cyber-cron-persistence',
  'cyber-powershell-encoded', 'cyber-attack-mapper', 'cyber-ransomware-renames', 'cyber-upload-baseline',
  'cyber-magic-bytes', 'cyber-super-timeline', 'cyber-exif-gps', 'cyber-strings-tool', 'cyber-evidence-hashes',
  'cyber-browser-history', 'cyber-zip-central-dir', 'cyber-timestomp-detect', 'cyber-usb-history',
  'cyber-email-received', 'cyber-pcap-reader', 'cyber-file-slack', 'cyber-pe-header', 'cyber-hex-pattern-match',
  'cyber-packed-entropy', 'cyber-macro-iocs', 'cyber-fuzzy-similarity', 'cyber-import-hash', 'cyber-sandbox-verdict',
  'cyber-mqtt-topic-acl', 'cyber-iot-default-creds', 'cyber-firmware-secrets', 'cyber-cloudtrail-root',
  'cyber-secret-scanner', 'data-welch-t', 'data-simpsons-paradox', 'data-weighted-average', 'data-histogram-bins',
  'data-ols-line', 'data-r-squared', 'data-sample-size', 'data-permutation-test', 'ts-rolling-mean', 'ts-resample',
  'ts-seasonal-naive', 'ts-exp-smoothing', 'ts-lag-features', 'ts-rolling-anomaly', 'ts-autocorrelation',
  'ts-time-split', 'ts-forecast-errors', 'ts-holt-trend', 'nlp-tokenize', 'nlp-bag-of-words', 'nlp-tfidf',
  'nlp-cosine-similarity', 'nlp-ngrams', 'nlp-keywords', 'nlp-sentiment-lexicon', 'nlp-language-id', 'nlp-bpe',
  'nlp-regex-entities', 'ml-logistic-regression', 'ml-roc-auc', 'ml-cross-validation', 'ml-decision-stump',
  'ml-gini', 'ml-decision-tree', 'ml-feature-importance', 'ml-class-imbalance', 'ml-leakage-fix',
  'ml-sklearn-pipeline', 'ml-grid-search', 'ml-pca', 'ml-kmeans-elbow', 'ml-naive-bayes', 'ml-perceptron',
  'ml-cross-entropy', 'ml-ridge', 'ml-recommender', 'ml-isolation-forest', 'ml-threshold-cost', 'dl-activations',
  'dl-forward-pass', 'dl-backprop', 'dl-conv2d', 'dl-batch-norm', 'dl-attention', 'dsa-serialize-tree',
  'dsa-tree-diameter', 'dsa-path-sum', 'dsa-trie-autocomplete', 'dsa-right-side-view', 'dsa-kth-smallest-bst',
  'dsa-top-k-frequent', 'dsa-kth-largest', 'dsa-merge-k-sorted', 'dsa-median-stream', 'dsa-task-scheduler',
  'dsa-heap-from-scratch', 'dsa-merge-sort', 'dsa-quickselect', 'dsa-search-rotated', 'dsa-first-last-position',
  'dsa-integer-sqrt', 'dsa-min-speed', 'dsa-counting-sort', 'dsa-sort-colors', 'dsa-insertion-sort',
  'dsa-peak-element', 'dsa-valid-palindrome', 'dsa-anagram-check', 'dsa-longest-palindrome', 'dsa-kmp',
  'dsa-rabin-karp', 'dsa-string-compression', 'dsa-min-window', 'dsa-common-prefix', 'dsa-union-find',
  'dsa-bipartite', 'dsa-directed-cycle', 'dsa-word-ladder', 'dsa-kruskal', 'dsa-bellman-ford', 'dsa-floyd-warshall',
  'dsa-rotting-oranges', 'dsa-bridges', 'dsa-flood-fill', 'dsa-climbing-stairs', 'dsa-house-robber', 'dsa-lis',
  'dsa-lcs', 'dsa-edit-distance', 'dsa-knapsack', 'dsa-unique-paths', 'dsa-word-break', 'dsa-partition-subset',
  'dsa-matrix-chain', 'dsa-activity-selection', 'dsa-jump-game', 'dsa-gas-station', 'dsa-meeting-rooms',
  'dsa-subsets', 'dsa-n-queens'
);

-- ---------------------------------------------------------------- validation
create or replace function public.draft_problems(p_slug text, p_draft bigint, c jsonb) returns text[]
language plpgsql stable security definer set search_path = public as $$
declare
  p text[] := '{}';
  dom text := c ->> 'domain';
  kind text := coalesce(c ->> 'kind', 'code');
  sides text[] := case c ->> 'domain' when 'cyber' then array['attack', 'defence', 'forensics']
    when 'data' then array['analysis', 'ml'] when 'dsa' then array['ds', 'algo'] else '{}'::text[] end;
  cat challenge_catalog;
  e jsonb;
  n int;
begin
  if coalesce(p_slug, '') !~ '^[a-z0-9-]{3,60}$' then p := p || 'Slug: 3 to 60 lowercase letters, digits and dashes'::text; end if;
  select * into cat from challenge_catalog k where k.slug = p_slug;
  if cat.slug is not null and cat.draft_id is distinct from p_draft then
    if cat.draft_id is null and cat.planned then
      if dom is distinct from cat.domain then p := p || 'Field: this planned challenge belongs to another field'::text; end if;
    else
      p := p || 'Slug: already used by another challenge, pick a new one'::text;
    end if;
  end if;
  if octet_length(c::text) > 200000 then p := p || 'Size: keep the whole challenge under 200 KB'::text; end if;
  if dom is null or dom not in ('cyber', 'data', 'dsa') then p := p || 'Field: choose Cybersecurity, Data Science & ML or DSA'::text; end if;
  if not (coalesce(c ->> 'side', '') = any (sides)) then p := p || 'Side: pick one that belongs to the field'::text; end if;
  if kind not in ('code', 'patch', 'lab', 'investigate') then p := p || 'Kind: code, patch, lab or investigate'::text; end if;
  if kind = 'lab' and dom is distinct from 'cyber' then p := p || 'Kind: labs are for Cybersecurity'::text; end if;
  if char_length(trim(coalesce(c ->> 'track', ''))) not between 2 and 60 then p := p || 'Track: pick a track'::text; end if;
  if coalesce(c ->> 'level', '') not in ('Easy', 'Medium', 'Hard') then p := p || 'Level: Easy, Medium or Hard'::text; end if;
  if not coalesce((c ->> 'minutes') ~ '^\d{1,3}$' and (c ->> 'minutes')::int between 5 and 120, false) then
    p := p || 'Minutes: an estimate between 5 and 120'::text;
  end if;
  if char_length(trim(coalesce(c ->> 'summary', ''))) not between 20 and 300 then p := p || 'Summary: one sentence, 20 to 300 characters'::text; end if;
  if not public.text_list_ok(c -> 'lesson', 1, 6, 2000) then p := p || 'Lesson: 1 to 6 paragraphs'::text; end if;
  if not public.text_list_ok(c #> '{hood,text}', 1, 6, 2000) then p := p || 'Under the hood: 1 to 6 paragraphs'::text; end if;
  if not public.text_list_ok(c #> '{task,statement}', 1, 6, 2000) then p := p || 'Task: 1 to 6 paragraphs saying what to do'::text; end if;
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

  if kind = 'investigate' then
    if char_length(trim(coalesce(c #>> '{evidence,name}', ''))) not between 2 and 80 then p := p || 'Evidence: give the file a name, like conn.log'::text; end if;
    if char_length(coalesce(c #>> '{evidence,csv}', '')) not between 10 and 100000
       or coalesce(array_length(regexp_split_to_array(trim(c #>> '{evidence,csv}'), '\n'), 1), 0) not between 2 and 2001 then
      p := p || 'Evidence: a CSV with a header row and 1 to 2000 rows, under 100 000 characters'::text;
    end if;
    n := case when jsonb_typeof(c -> 'questions') = 'array' then jsonb_array_length(c -> 'questions') else 0 end;
    if n not between 1 and 6 or exists (select 1 from jsonb_array_elements(c -> 'questions') q
         where char_length(trim(coalesce(q ->> 'q', ''))) not between 5 and 300
            or (q ? 'tolerance' and jsonb_typeof(q -> 'tolerance') <> 'number')) then
      p := p || 'Questions: 1 to 6, each 5 to 300 characters'::text;
    end if;
    if not public.text_list_ok(c -> 'answers', n, n, 200) or n = 0 then p := p || 'Answers: one for each question'::text; end if;
  else
    if kind = 'lab' and not public.text_list_ok(c #> '{lab,target}', 1, 6, 2000) then
      p := p || 'Lab target: 1 to 6 paragraphs on the simulated target and what it lets you do'::text;
    end if;
    if char_length(trim(coalesce(c ->> 'starter', ''))) = 0 or char_length(c ->> 'starter') > 60000 then p := p || 'Starter code: needed, under 60 000 characters'::text; end if;
    if char_length(trim(coalesce(c ->> 'solution', ''))) = 0 or char_length(c ->> 'solution') > 60000 then p := p || 'Solution: needed, under 60 000 characters'::text; end if;
    if coalesce(c ->> 'tests', '') !~ '__t\(' or char_length(c ->> 'tests') > 60000 then p := p || 'Tests: call __t("name", fn, hidden) for each test'::text; end if;
  end if;
  return p;
end $$;

-- investigate drafts have no code to run: their questions and answers are checked by draft_problems
create or replace function public.draft_check_ok(d public.drafts, need_admin boolean) returns boolean
language sql stable set search_path = public as $$
  select coalesce(d.content ->> 'kind', 'code') = 'investigate' or (
    coalesce((d.checked ->> 'ok')::boolean, false)
     and d.checked ->> 'hash' = public.draft_code_hash(d.content)
     and (not need_admin or (d.checked ->> 'by_role') in ('admin', 'super_admin', 'owner')))
$$;

-- ---------------------------------------------------------------- publishing claims a planned slug
create or replace function public.review_draft(p_id bigint, p_publish boolean, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d drafts; probs text[]; claimed int;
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
      on conflict (slug) do update set side = excluded.side, points = excluded.points, domain = excluded.domain,
        draft_id = excluded.draft_id, planned = false
      where challenge_catalog.draft_id = excluded.draft_id or (challenge_catalog.draft_id is null and challenge_catalog.planned);
    get diagnostics claimed = row_count;
    if claimed = 0 then raise exception 'Cannot publish: that slug belongs to another challenge'; end if;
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

-- ---------------------------------------------------------------- reads
-- planned slugs someone already started a draft for (the editor hides them; content batches skip them)
create function public.claimed_plan_slugs() returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(d.slug order by d.slug), '{}') from drafts d
  join challenge_catalog k on k.slug = d.slug
  where k.planned or k.draft_id = d.id
$$;

-- published challenges, without the solution or investigate answers
create or replace function public.published_challenges() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'slug', d.slug, 'title', d.title,
      'author', p.display_name, 'author_id', d.author_id, 'published_at', d.published_at,
      'credit', (select pp.display_name from proposals pr join profiles pp on pp.id = pr.author_id where pr.id = d.proposal_id),
      'content', d.content - 'solution' - 'answers' - 'scenario' - 'credit') order by d.published_at, d.id), '[]')
  from drafts d join profiles p on p.id = d.author_id
  where d.status = 'published'
$$;

-- one answer: case, spaces and thousands separators do not matter; "a | b" accepts either; a numeric question with
-- a tolerance accepts anything within it
create function public.answer_matches(given text, expected text, tolerance numeric) returns boolean
language plpgsql immutable set search_path = public as $$
declare alt text; g text := lower(regexp_replace(trim(coalesce(given, '')), '\s+', ' ', 'g')); gn numeric; en numeric;
begin
  if g = '' then return false; end if;
  foreach alt in array string_to_array(expected, '|') loop
    alt := lower(regexp_replace(trim(alt), '\s+', ' ', 'g'));
    if tolerance is not null then
      begin
        gn := replace(regexp_replace(g, '[^0-9.,-]', '', 'g'), ',', '')::numeric;
        en := replace(alt, ',', '')::numeric;
        if abs(gn - en) <= tolerance then return true; end if;
      exception when others then null;
      end;
    elsif g = alt or replace(g, ',', '') = replace(alt, ',', '') then
      return true;
    end if;
  end loop;
  return false;
end $$;

-- marks a learner's answers to a published investigate challenge: one true/false per question, nothing more
create function public.check_answers(p_slug text, p_answers jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d drafts; out jsonb := '[]'; i int;
begin
  select * into d from drafts where slug = p_slug and status = 'published' and content ->> 'kind' = 'investigate';
  if d.id is null then raise exception 'No such challenge'; end if;
  if jsonb_typeof(p_answers) <> 'array' or octet_length(p_answers::text) > 4000 then raise exception 'Send one answer per question'; end if;
  for i in 0 .. jsonb_array_length(d.content -> 'answers') - 1 loop
    out := out || to_jsonb(public.answer_matches(p_answers ->> i, d.content -> 'answers' ->> i,
      (d.content -> 'questions' -> i ->> 'tolerance')::numeric));
  end loop;
  return out;
end $$;

-- new functions only (create or replace keeps the grants 0009 gave the others)
revoke execute on function public.claimed_plan_slugs(), public.answer_matches(text, text, numeric),
  public.check_answers(text, jsonb) from public, anon;
grant execute on function public.claimed_plan_slugs(), public.answer_matches(text, text, numeric),
  public.check_answers(text, jsonb) to authenticated;
grant execute on function public.check_answers(text, jsonb) to anon;
