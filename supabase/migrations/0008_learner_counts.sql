-- SkillDeck 0008: count learners, not the team.
-- Member, sign-up, activity, solve and college numbers on the owner and operations dashboards now count
-- students only. The owner, super admins, admins and developers can still learn and solve, but they are
-- the team: they are counted separately (team_size, users by role) and kept out of the learner numbers.

-- submissions by students only (the dashboards' activity numbers)
create view public.learner_submissions with (security_invoker = true) as
  select s.* from public.submissions s join public.profiles p on p.id = s.user_id where p.role = 'student';
revoke all on public.learner_submissions from anon, authenticated;

create or replace function public.platform_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.require_role('admin');
  return jsonb_build_object(
    'users', (select jsonb_object_agg(role, n) from (select role, count(*) n from profiles group by role) r),
    'learners', (select count(*) from profiles where role = 'student'),
    'active_today', (select count(distinct user_id) from learner_submissions where created_at > now() - interval '1 day'),
    'submissions_14d', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'n', n) order by d) from
        (select date_trunc('day', created_at)::date d, count(*) n from learner_submissions
         where created_at > now() - interval '14 days' group by 1) x), '[]'),
    'messages_today', (select count(*) from messages where created_at > now() - interval '1 day'),
    'open_reports', (select count(*) from reports where status = 'open'),
    'drafts_in_review', (select count(*) from drafts where status = 'in_review'),
    'pending_applications', (select count(*) from developer_applications where status = 'pending'),
    'open_proposals', (select count(*) from proposals where status in ('open', 'under_review') and not hidden));
end $$;

create or replace function public.owner_overview() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.require_role('owner');
  return jsonb_build_object(
    'members', (select count(*) from profiles where role = 'student'),
    'team_size', (select count(*) from profiles where role <> 'student'),
    'roles', (select coalesce(jsonb_object_agg(role, n), '{}') from (select role, count(*) n from profiles group by role) r),
    'new_7d', (select count(*) from profiles where role = 'student' and created_at > now() - interval '7 days'),
    'new_30d', (select count(*) from profiles where role = 'student' and created_at > now() - interval '30 days'),
    'signups_12w', coalesce((select jsonb_agg(jsonb_build_object('week', w, 'n', n) order by w) from
        (select date_trunc('week', created_at)::date w, count(*) n from profiles
         where role = 'student' and created_at > now() - interval '12 weeks' group by 1) x), '[]'),
    'active_1d', (select count(distinct user_id) from learner_submissions where created_at > now() - interval '1 day'),
    'active_7d', (select count(distinct user_id) from learner_submissions where created_at > now() - interval '7 days'),
    'active_30d', (select count(distinct user_id) from learner_submissions where created_at > now() - interval '30 days'),
    'submissions_30d', (select count(*) from learner_submissions where created_at > now() - interval '30 days'),
    'solves_by_field', (select coalesce(jsonb_object_agg(domain, n), '{}') from
        (select c.domain, count(*) n from progress g join challenge_catalog c on c.slug = g.slug join profiles p on p.id = g.user_id
          where p.role = 'student' group by c.domain) f),
    'top_colleges', coalesce((select jsonb_agg(jsonb_build_object('college', college, 'n', n) order by n desc, college) from
        (select college, count(*) n from profiles where role = 'student' and coalesce(trim(college), '') <> '' group by college order by count(*) desc, college limit 8) c), '[]'),
    'community', jsonb_build_object(
        'ideas', (select count(*) from proposals where not hidden),
        'ideas_adopted', (select count(*) from proposals where status = 'adopted'),
        'messages_30d', (select count(*) from messages where created_at > now() - interval '30 days'),
        'solutions', (select count(*) from solutions),
        'reviews', (select count(*) from reviews where not hidden),
        'open_reports', (select count(*) from reports where status = 'open')),
    'plan_interest', jsonb_build_object(
        'pro', (select count(*) from plan_interest where plan = 'pro'),
        'campus', (select count(*) from plan_interest where plan = 'campus'),
        'industry_projects', (select count(*) from feature_interest where feature = 'industry_projects'),
        'team_up', (select count(*) from feature_interest where feature = 'team_up')),
    'role_picks', (select coalesce(jsonb_object_agg(role_pick, n), '{}') from
        (select role_pick, count(*) n from feature_interest where role_pick is not null group by role_pick) r),
    'interest_notes', coalesce((select jsonb_agg(jsonb_build_object('plan', plan, 'note', note, 'name', name, 'college', college, 'at', at) order by at desc) from (
        select i.plan, i.note, p.display_name name, p.college, i.created_at at
          from plan_interest i join profiles p on p.id = i.user_id where i.note <> ''
        union all
        select f.feature, f.note, p.display_name, p.college, f.created_at
          from feature_interest f join profiles p on p.id = f.user_id where f.note <> ''
        order by 5 desc limit 30) n), '[]'),
    'team', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.display_name, 'role', p.role,
        'last_action', (select max(created_at) from audit_log a where a.actor = p.id),
        'actions_30d', (select count(*) from audit_log a where a.actor = p.id and a.created_at > now() - interval '30 days'))
        order by p.role desc, p.display_name)
      from profiles p where p.role >= 'developer'), '[]'));
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
