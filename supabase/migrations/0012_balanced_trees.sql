-- SkillDeck 0012: the Balanced trees unit for DSA (BST delete and range queries, AVL balance factors and rotations,
-- red-black rules and insert). Adds its 8 challenges to the catalog so solves count for points and leaderboards,
-- and a study room for the new track. Run once in the Supabase SQL editor, after 0011. Safe to run twice.

insert into public.challenge_catalog (slug, side, points, domain) values
  ('dsa-bst-delete', 'ds', 200, 'dsa'),
  ('dsa-sorted-array-to-bst', 'ds', 100, 'dsa'),
  ('dsa-bst-range-query', 'ds', 200, 'dsa'),
  ('dsa-balance-factors', 'ds', 100, 'dsa'),
  ('dsa-avl-rotation-type', 'ds', 200, 'dsa'),
  ('dsa-avl-insert', 'ds', 300, 'dsa'),
  ('dsa-rb-validate', 'ds', 200, 'dsa'),
  ('dsa-rb-insert', 'ds', 300, 'dsa')
on conflict (slug) do nothing;

insert into public.channels (kind, key, title) values
  ('track', 'track:balanced-trees', 'Balanced trees')
on conflict (key) do nothing;
