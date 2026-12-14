-- SkillDeck 0010: more kinds in the challenge editor, and building planned challenges from it.
-- 1. Drafts can be "investigate" (evidence files + questions answered in the lab terminal) or "lab"
--    (the same, plus a sandboxed lab network of stored web pages, scans and DNS records), besides "code".
--    The browser check runs every question's command in the lab terminal and confirms it prints an accepted answer.
-- 2. A planned challenge ("coming soon", already in the catalog since 0005) can be written in the editor:
--    its slug is free until a published draft claims it.
-- 3. Published challenges never include the accepted answers or the commands that find them: learners'
--    answers are compared with SHA-256 hashes in the browser.
-- Safe to run once on top of 0009.

alter table public.challenge_catalog add column if not exists planned boolean not null default false;

-- planned challenges with no built version yet (src/content/plan.ts and the planned list in challenges.ts, 14 Dec 2026)
update public.challenge_catalog set planned = true where draft_id is null and slug in (
  'cyber-totp',
  'cyber-hmac-webhook',
  'cyber-rsa-toy',
  'cyber-diffie-hellman',
  'cyber-ecb-detect',
  'cyber-pkcs7-padding',
  'cyber-dictionary-attack',
  'cyber-password-entropy',
  'cyber-cert-expiry',
  'cyber-merkle-root',
  'cyber-shamir-secret',
  'cyber-impossible-travel',
  'cyber-scanner-in-weblogs',
  'cyber-windows-4625',
  'cyber-password-spray',
  'cyber-sigma-matcher',
  'cyber-ioc-matcher',
  'cyber-admin-group-change',
  'cyber-dga-detect',
  'cyber-log-normalise',
  'cyber-alert-dedup',
  'cyber-off-hours-login',
  'cyber-cron-persistence',
  'cyber-powershell-encoded',
  'cyber-attack-mapper',
  'cyber-ransomware-renames',
  'cyber-upload-baseline',
  'cyber-magic-bytes',
  'cyber-super-timeline',
  'cyber-exif-gps',
  'cyber-strings-tool',
  'cyber-evidence-hashes',
  'cyber-browser-history',
  'cyber-zip-central-dir',
  'cyber-timestomp-detect',
  'cyber-usb-history',
  'cyber-email-received',
  'cyber-pcap-reader',
  'cyber-file-slack',
  'cyber-pe-header',
  'cyber-hex-pattern-match',
  'cyber-packed-entropy',
  'cyber-macro-iocs',
  'cyber-fuzzy-similarity',
  'cyber-import-hash',
  'cyber-sandbox-verdict',
  'cyber-mqtt-topic-acl',
  'cyber-iot-default-creds',
  'cyber-firmware-secrets',
  'cyber-cloudtrail-root',
  'cyber-secret-scanner',
  'data-weighted-average',
  'data-histogram-bins',
  'data-ols-line',
  'data-r-squared',
  'data-sample-size',
  'data-permutation-test',
  'ts-rolling-mean',
  'ts-resample',
  'ts-seasonal-naive',
  'ts-exp-smoothing',
  'ts-lag-features',
  'ts-rolling-anomaly',
  'ts-autocorrelation',
  'ts-time-split',
  'ts-forecast-errors',
  'nlp-tokenize',
  'nlp-bag-of-words',
  'nlp-tfidf',
  'nlp-cosine-similarity',
  'nlp-ngrams',
  'nlp-keywords',
  'nlp-sentiment-lexicon',
  'nlp-language-id',
  'nlp-bpe',
  'nlp-regex-entities',
  'ml-logistic-regression',
  'ml-roc-auc',
  'ml-cross-validation',
  'ml-decision-stump',
  'ml-gini',
  'ml-decision-tree',
  'ml-feature-importance',
  'ml-class-imbalance',
  'ml-leakage-fix',
  'ml-sklearn-pipeline',
  'ml-grid-search',
  'ml-pca',
  'ml-kmeans-elbow',
  'ml-naive-bayes',
  'ml-perceptron',
  'ml-cross-entropy',
  'ml-ridge',
  'ml-recommender',
  'ml-isolation-forest',
  'ml-threshold-cost',
  'dl-activations',
  'dl-forward-pass',
  'dl-backprop',
  'dl-conv2d',
  'dl-batch-norm',
  'dl-attention',
  'dsa-serialize-tree',
  'dsa-tree-diameter',
  'dsa-path-sum',
  'dsa-trie-autocomplete',
  'dsa-right-side-view',
  'dsa-kth-smallest-bst',
  'dsa-top-k-frequent',
  'dsa-kth-largest',
  'dsa-merge-k-sorted',
  'dsa-median-stream',
  'dsa-task-scheduler',
  'dsa-heap-from-scratch',
  'dsa-merge-sort',
  'dsa-quickselect',
  'dsa-search-rotated',
  'dsa-first-last-position',
  'dsa-integer-sqrt',
  'dsa-min-speed',
  'dsa-counting-sort',
  'dsa-sort-colors',
  'dsa-insertion-sort',
  'dsa-peak-element',
  'dsa-valid-palindrome',
  'dsa-anagram-check',
  'dsa-longest-palindrome',
  'dsa-kmp',
  'dsa-rabin-karp',
  'dsa-string-compression',
  'dsa-min-window',
  'dsa-common-prefix',
  'dsa-union-find',
  'dsa-bipartite',
  'dsa-directed-cycle',
  'dsa-word-ladder',
  'dsa-kruskal',
  'dsa-bellman-ford',
  'dsa-floyd-warshall',
  'dsa-rotting-oranges',
  'dsa-bridges',
  'dsa-flood-fill',
  'dsa-climbing-stairs',
  'dsa-house-robber',
  'dsa-lis',
  'dsa-lcs',
  'dsa-edit-distance',
  'dsa-knapsack',
  'dsa-unique-paths',
  'dsa-word-break',
  'dsa-partition-subset',
  'dsa-matrix-chain',
  'dsa-activity-selection',
  'dsa-jump-game',
  'dsa-gas-station',
  'dsa-meeting-rooms',
  'dsa-subsets',
  'dsa-n-queens',
  'xss-comment-wall',
  'arp-spoof-detect',
  'tcp-handshake',
  'port-scan-detector',
  'jwt-none-alg',
  'yara-first-rule',
  'file-carving',
  'volatility-pslist',
  'data-join-sales',
  'data-ab-test',
  'ml-overfitting',
  'ml-kmeans-scratch',
  'cloud-iam-least-privilege',
  'cloud-public-bucket',
  'cloud-k8s-deployment',
  'cloud-bill-estimate'
);

-- the check covers what the learner works with: code for code challenges; files, lab and questions otherwise.
-- Code drafts hash exactly as in 0009, so checks already recorded stay valid.
create or replace function public.draft_code_hash(c jsonb) returns text language sql immutable as $$
  select case when coalesce(c ->> 'kind', 'code') in ('investigate', 'lab')
    then md5(coalesce(c -> 'files', 'null')::text || chr(31) || coalesce(c -> 'lab', 'null')::text || chr(31) || coalesce(c -> 'questions', 'null')::text)
    else md5(coalesce(c ->> 'starter', '') || chr(31) || coalesce(c ->> 'tests', '') || chr(31) || coalesce(c ->> 'solution', '')) end
$$;

create or replace function public.draft_problems(p_slug text, p_draft bigint, c jsonb) returns text[]
language plpgsql stable security definer set search_path = public as $$
declare
  p text[] := '{}';
  dom text := c ->> 'domain';
  sides text[] := case c ->> 'domain' when 'cyber' then array['attack', 'defence', 'forensics']
    when 'data' then array['analysis', 'ml'] when 'dsa' then array['ds', 'algo'] else '{}'::text[] end;
  e jsonb;
begin
  if coalesce(p_slug, '') !~ '^[a-z0-9-]{3,60}$' then p := p || 'Slug: 3 to 60 lowercase letters, digits and dashes'::text; end if;
  -- a planned slug ("coming soon") nobody has claimed yet is free to build; anything else in the catalog is taken
  if exists (select 1 from challenge_catalog k where k.slug = p_slug and k.draft_id is distinct from p_draft
             and not (k.planned and k.draft_id is null)) then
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
  if coalesce(c ->> 'kind', 'code') not in ('code', 'investigate', 'lab') then p := p || 'Kind: write code, investigate or lab'::text; end if;
  if c ->> 'kind' = 'lab' and dom is distinct from 'cyber' then p := p || 'Kind: labs are for Cybersecurity only'::text; end if;
  if coalesce(c ->> 'kind', 'code') = 'code' then
    if char_length(trim(coalesce(c ->> 'starter', ''))) = 0 or char_length(c ->> 'starter') > 60000 then p := p || 'Starter code: needed, under 60 000 characters'::text; end if;
    if char_length(trim(coalesce(c ->> 'solution', ''))) = 0 or char_length(c ->> 'solution') > 60000 then p := p || 'Solution: needed, under 60 000 characters'::text; end if;
    if coalesce(c ->> 'tests', '') !~ '__t\(' or char_length(c ->> 'tests') > 60000 then p := p || 'Tests: call __t("name", fn, hidden) for each test'::text; end if;
  else
    -- investigate and lab: evidence files, questions answered in the lab terminal, and (for labs) the lab network
    if not coalesce(jsonb_typeof(c -> 'files') = 'object' and (select count(*) from jsonb_object_keys(c -> 'files')) between 1 and 20, false) then
      p := p || 'Evidence: 1 to 20 files'::text;
    elsif exists (select 1 from jsonb_each(c -> 'files') f where f.key !~ '^/[A-Za-z0-9._/-]{1,120}$' or f.key ~ '(^|/)\.\.(/|$)' or jsonb_typeof(f.value) <> 'string') then
      p := p || 'Evidence: file paths start with / and use letters, digits, dot, dash and underscore'::text;
    end if;
    if octet_length(coalesce(c -> 'files', '{}')::text) + octet_length(coalesce(c -> 'lab', '{}')::text) > 150000 then
      p := p || 'Evidence: keep files and lab together under 150 KB'::text;
    end if;
    if c ->> 'kind' = 'lab' and not coalesce(jsonb_typeof(c -> 'lab') = 'object'
       and (coalesce(c #> '{lab,http}', '{}') <> '{}' or coalesce(c #> '{lab,scan}', '{}') <> '{}' or coalesce(c #> '{lab,dns}', '{}') <> '{}'), false) then
      p := p || 'Lab network: add at least one lab host (web pages, a scan or DNS records)'::text;
    end if;
    if not coalesce(jsonb_typeof(c -> 'questions') = 'array' and jsonb_array_length(c -> 'questions') between 1 and 8, false) then
      p := p || 'Questions: 1 to 8'::text;
    else
      for e in select * from jsonb_array_elements(c -> 'questions') loop
        if char_length(trim(coalesce(e ->> 'q', ''))) not between 10 and 600
           or not public.text_list_ok(e -> 'accept', 1, 10, 200)
           or not coalesce(jsonb_typeof(e -> 'hashes') = 'array' and jsonb_array_length(e -> 'hashes') = jsonb_array_length(e -> 'accept'), false)
           or char_length(trim(coalesce(e ->> 'solve', ''))) not between 2 and 500 then
          p := p || 'Questions: each needs the question, 1 to 10 accepted answers and a command that finds the answer'::text; exit;
        end if;
      end loop;
    end if;
  end if;
  return p;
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
      raise exception 'Run the checks yourself before publishing: every check must pass (tests for code, every question''s command for investigations and labs)';
    end if;
    insert into challenge_catalog (slug, side, points, domain, draft_id)
      values (d.slug, d.content ->> 'side', case d.content ->> 'level' when 'Easy' then 100 when 'Medium' then 200 else 300 end,
              d.content ->> 'domain', d.id)
      on conflict (slug) do update set side = excluded.side, points = excluded.points, domain = excluded.domain,
        draft_id = excluded.draft_id, planned = false
      where challenge_catalog.draft_id = excluded.draft_id or (challenge_catalog.planned and challenge_catalog.draft_id is null);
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
    raise exception 'Run the checks first: for code, the solution must pass every test and the starter must fail one; for investigations and labs, every question''s command must print its answer';
  end if;
  update drafts set status = 'in_review', updated_at = now() where id = p_id;
  perform public.audit('draft.submit', p_id::text);
  return jsonb_build_object('ok', true);
end $$;

-- every published community challenge, for everyone, without the solution, the accepted answers or the solve commands
create or replace function public.published_challenges() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'slug', d.slug, 'title', d.title,
      'author', p.display_name, 'author_id', d.author_id, 'published_at', d.published_at,
      'credit', (select pp.display_name from proposals pr join profiles pp on pp.id = pr.author_id where pr.id = d.proposal_id),
      'content', case when jsonb_typeof(d.content -> 'questions') = 'array'
        then jsonb_set(d.content - 'solution' - 'scenario' - 'credit', '{questions}',
          (select coalesce(jsonb_agg(q - 'accept' - 'solve' order by n), '[]') from jsonb_array_elements(d.content -> 'questions') with ordinality as t(q, n)))
        else d.content - 'solution' - 'scenario' - 'credit' end) order by d.published_at, d.id), '[]')
  from drafts d join profiles p on p.id = d.author_id
  where d.status = 'published'
$$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
grant execute on function public.published_challenges() to anon;
