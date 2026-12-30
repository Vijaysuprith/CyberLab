-- SkillDeck 0017: Cloud batch 2 joins the catalog (12 challenges), so solves count for points and leaderboards.
-- Run once in the Supabase SQL editor, after 0016. Safe to run twice.

insert into public.challenge_catalog (slug, side, points, domain) values
  ('cloud-iam-policy-simulator', 'cloud', 300, 'cloud'),
  ('cloud-cidr-planner', 'cloud', 200, 'cloud'),
  ('cloud-route-table-lookup', 'cloud', 200, 'cloud'),
  ('cloud-token-bucket', 'cloud', 200, 'cloud'),
  ('cloud-retry-backoff', 'cloud', 200, 'cloud'),
  ('cloud-circuit-breaker', 'cloud', 300, 'cloud'),
  ('cloud-consistent-hashing', 'cloud', 300, 'cloud'),
  ('cloud-rightsizing', 'cloud', 200, 'cloud'),
  ('cloud-storage-lifecycle', 'cloud', 300, 'cloud'),
  ('cloud-resource-graph', 'cloud', 300, 'cloud'),
  ('cloud-dockerfile-lint', 'cloud', 200, 'cloud'),
  ('cloud-canary-analysis', 'cloud', 200, 'cloud')
on conflict (slug) do nothing;
