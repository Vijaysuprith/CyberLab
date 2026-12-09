-- SkillDeck 0006: the Owner role.
-- Run this file on its own, then 0007. Postgres only lets a new enum value be used after the
-- statement that adds it has been committed, so this file holds just that one change.
--
-- Roles from lowest to highest: student < developer < admin < super_admin < owner.
-- The owner is the person the platform belongs to (Vijay). Owners are set in SQL only; no one can
-- become owner from the app.
alter type public.app_role add value if not exists 'owner' after 'super_admin';
