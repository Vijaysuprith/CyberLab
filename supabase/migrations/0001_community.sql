-- CyberCode: accounts, roles, community and moderation.
-- Runs on Supabase (auth schema, auth.uid(), anon/authenticated roles provided by Supabase).
-- Permission model: docs/ROLES.md. Every table has row-level security; privileged
-- changes go through SECURITY DEFINER functions that check the caller's role and
-- write the audit log. Clients never update role, hidden or status columns directly.

create type public.app_role as enum ('student', 'developer', 'admin', 'super_admin');
create type public.proposal_status as enum ('open', 'under_review', 'adopted', 'declined');
create type public.draft_status as enum ('draft', 'in_review', 'published', 'rejected');

-- ---------------------------------------------------------------- tables
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40),
  college text check (char_length(college) <= 80),
  role public.app_role not null default 'student',
  muted_until timestamptz,
  dms_open boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.developer_applications (
  user_id uuid primary key references public.profiles (id) on delete cascade default auth.uid(),
  note text not null check (char_length(note) between 10 and 1000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  decided_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.progress (
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  slug text not null check (slug ~ '^[a-z0-9-]{3,60}$'),
  solved_at timestamptz not null default now(),
  primary key (user_id, slug)
);

create table public.submissions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  slug text not null check (slug ~ '^[a-z0-9-]{3,60}$'),
  passed int not null check (passed >= 0),
  total int not null check (total >= 0 and passed <= total),
  failed text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index on public.submissions (slug);

create table public.reviews (
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  slug text not null,
  rating int not null check (rating between 1 and 5),
  difficulty text not null check (difficulty in ('too easy', 'about right', 'too hard')),
  body text not null default '' check (char_length(body) <= 1000),
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, slug)
);

create table public.proposals (
  id bigint generated always as identity primary key,
  author_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  title text not null check (char_length(title) between 5 and 120),
  body text not null check (char_length(body) between 20 and 4000),
  side text not null check (side in ('attack', 'defence', 'forensics')),
  track text not null check (char_length(track) <= 60),
  example text not null default '' check (char_length(example) <= 2000),
  status public.proposal_status not null default 'open',
  decision_note text,
  adopted_draft bigint,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.proposal_votes (
  proposal_id bigint not null references public.proposals (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  primary key (proposal_id, user_id)
);

create table public.comments (
  id bigint generated always as identity primary key,
  author_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  target_kind text not null check (target_kind in ('proposal', 'challenge')),
  target_id text not null,
  body text not null check (char_length(body) between 1 and 2000),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.comments (target_kind, target_id);

create table public.channels (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('challenge', 'track', 'dm')),
  key text not null unique,
  title text not null,
  created_at timestamptz not null default now()
);

create table public.channel_members (
  channel_id bigint not null references public.channels (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (channel_id, user_id)
);

create table public.messages (
  id bigint generated always as identity primary key,
  channel_id bigint not null references public.channels (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  body text not null check (char_length(body) between 1 and 2000),
  has_code boolean generated always as (position('```' in body) > 0) stored,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.messages (channel_id, id);

create table public.blocks (
  blocker uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  blocked uuid not null references public.profiles (id) on delete cascade,
  primary key (blocker, blocked)
);

create table public.reports (
  id bigint generated always as identity primary key,
  reporter uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  target_kind text not null check (target_kind in ('message', 'comment', 'review', 'proposal')),
  target_id text not null,
  reason text not null check (char_length(reason) between 3 and 500),
  snapshot text,
  target_author uuid,
  status text not null default 'open' check (status in ('open', 'resolved')),
  resolution text,
  resolved_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  unique (reporter, target_kind, target_id)
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid references public.profiles (id) on delete set null,
  action text not null,
  target text,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table public.settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table public.drafts (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  title text not null check (char_length(title) between 5 and 120),
  author_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  proposal_id bigint references public.proposals (id) on delete set null,
  status public.draft_status not null default 'draft',
  content jsonb not null default '{}',
  review_note text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- helpers
create function public.my_role() returns public.app_role
language sql stable security definer set search_path = public
as $$ select role from profiles where id = auth.uid() $$;

create function public.is_at_least(r public.app_role) returns boolean
language sql stable security definer set search_path = public
as $$ select coalesce((select role from profiles where id = auth.uid()) >= r, false) $$;

create function public.is_muted() returns boolean
language sql stable security definer set search_path = public
as $$ select coalesce((select muted_until > now() from profiles where id = auth.uid()), false) $$;

create function public.is_member(cid bigint) returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from channel_members where channel_id = cid and user_id = auth.uid()) $$;

create function public.can_read_channel(cid bigint) returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from channels c where c.id = cid and (c.kind <> 'dm' or public.is_member(cid))) $$;

-- code in a challenge channel is visible only to people who solved that challenge (or developers+)
create function public.code_visible(cid bigint) returns boolean
language sql stable security definer set search_path = public
as $$
  select c.kind <> 'challenge'
      or public.is_at_least('developer')
      or exists (select 1 from progress p where p.user_id = auth.uid() and 'challenge:' || p.slug = c.key)
  from channels c where c.id = cid
$$;

create function public.audit(action text, target text, detail jsonb default '{}') returns void
language sql security definer set search_path = public
as $$ insert into audit_log (actor, action, target, detail) values (auth.uid(), action, target, detail) $$;

create function public.setting(k text) returns jsonb
language sql stable security definer set search_path = public
as $$ select value from settings where key = k $$;

create function public.require_role(r public.app_role) returns void
language plpgsql stable security definer set search_path = public
as $$ begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not public.is_at_least(r) then raise exception 'This needs the % role or higher', r using errcode = '42501'; end if;
end $$;

-- ---------------------------------------------------------------- triggers
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public
as $$
declare name text;
begin
  if coalesce((select value from settings where key = 'signups_enabled'), 'true'::jsonb) = 'false'::jsonb then
    raise exception 'Sign-ups are closed right now';
  end if;
  name := left(trim(coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1), '')), 40);
  if char_length(name) < 2 then name := 'learner-' || left(new.id::text, 4); end if;
  insert into profiles (id, display_name) values (new.id, name);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.before_message() returns trigger
language plpgsql security definer set search_path = public
as $$
declare other uuid; k text;
begin
  if public.setting('chat_enabled') = 'false'::jsonb and not public.is_at_least('admin') then
    raise exception 'Chat is turned off by the admins right now';
  end if;
  if (select count(*) from messages where author_id = new.author_id and created_at > now() - interval '1 minute') >= 10 then
    raise exception 'Slow down: at most 10 messages a minute';
  end if;
  select key into k from channels where id = new.channel_id;
  if k like 'dm:%' then
    select user_id into other from channel_members where channel_id = new.channel_id and user_id <> new.author_id limit 1;
    if exists (select 1 from blocks where (blocker = other and blocked = new.author_id) or (blocker = new.author_id and blocked = other)) then
      raise exception 'You cannot message this person';
    end if;
  end if;
  return new;
end $$;
create trigger messages_guard before insert on public.messages
  for each row execute function public.before_message();

-- snapshot what was reported, so admins can judge it even if it is in a DM or edited later
create function public.before_report() returns trigger
language plpgsql security definer set search_path = public
as $$ begin
  if new.target_kind = 'message' then
    select body, author_id into new.snapshot, new.target_author from messages where id = new.target_id::bigint;
  elsif new.target_kind = 'comment' then
    select body, author_id into new.snapshot, new.target_author from comments where id = new.target_id::bigint;
  elsif new.target_kind = 'proposal' then
    select title || E'\n' || body, author_id into new.snapshot, new.target_author from proposals where id = new.target_id::bigint;
  elsif new.target_kind = 'review' then
    select body, user_id into new.snapshot, new.target_author from reviews
      where user_id = split_part(new.target_id, '/', 1)::uuid and slug = split_part(new.target_id, '/', 2);
  end if;
  if new.snapshot is null then raise exception 'Nothing to report'; end if;
  return new;
end $$;
create trigger reports_snapshot before insert on public.reports
  for each row execute function public.before_report();

-- ---------------------------------------------------------------- row-level security
alter table public.profiles enable row level security;
alter table public.developer_applications enable row level security;
alter table public.progress enable row level security;
alter table public.submissions enable row level security;
alter table public.reviews enable row level security;
alter table public.proposals enable row level security;
alter table public.proposal_votes enable row level security;
alter table public.comments enable row level security;
alter table public.channels enable row level security;
alter table public.channel_members enable row level security;
alter table public.messages enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.audit_log enable row level security;
alter table public.settings enable row level security;
alter table public.drafts enable row level security;

create policy "profiles readable by members" on public.profiles for select to authenticated using (true);
create policy "edit own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "own or admin" on public.developer_applications for select to authenticated using (user_id = auth.uid() or public.is_at_least('admin'));
create policy "apply for self" on public.developer_applications for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending' and public.my_role() = 'student');

create policy "own progress" on public.progress for select to authenticated using (user_id = auth.uid() or public.is_at_least('admin'));
create policy "own submissions" on public.submissions for select to authenticated using (user_id = auth.uid() or public.is_at_least('admin'));

create policy "visible reviews" on public.reviews for select to authenticated using (not hidden or user_id = auth.uid() or public.is_at_least('admin'));
create policy "review what you attempted" on public.reviews for insert to authenticated with check (
  user_id = auth.uid() and not public.is_muted()
  and exists (select 1 from submissions s where s.user_id = auth.uid() and s.slug = reviews.slug));
create policy "edit own review" on public.reviews for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own review" on public.reviews for delete to authenticated using (user_id = auth.uid());

create policy "visible proposals" on public.proposals for select to authenticated using (not hidden or author_id = auth.uid() or public.is_at_least('admin'));
create policy "post proposals" on public.proposals for insert to authenticated
  with check (author_id = auth.uid() and status = 'open' and not hidden and adopted_draft is null and not public.is_muted());
create policy "edit own open proposal" on public.proposals for update to authenticated
  using (author_id = auth.uid() and status = 'open') with check (author_id = auth.uid() and status = 'open');

create policy "votes readable" on public.proposal_votes for select to authenticated using (true);
create policy "vote as self" on public.proposal_votes for insert to authenticated with check (user_id = auth.uid());
create policy "unvote as self" on public.proposal_votes for delete to authenticated using (user_id = auth.uid());

create policy "visible comments" on public.comments for select to authenticated using (not hidden or author_id = auth.uid() or public.is_at_least('admin'));
create policy "comment as self" on public.comments for insert to authenticated with check (author_id = auth.uid() and not hidden and not public.is_muted());
create policy "delete own comment" on public.comments for delete to authenticated using (author_id = auth.uid());

create policy "readable channels" on public.channels for select to authenticated using (kind <> 'dm' or public.is_member(id));
create policy "see own memberships" on public.channel_members for select to authenticated using (user_id = auth.uid() or public.is_member(channel_id));

create policy "readable messages" on public.messages for select to authenticated using (
  public.can_read_channel(channel_id)
  and (not hidden or author_id = auth.uid() or public.is_at_least('admin'))
  and (not has_code or author_id = auth.uid() or public.code_visible(channel_id)));
create policy "post messages" on public.messages for insert to authenticated with check (
  author_id = auth.uid() and not hidden and not public.is_muted() and public.can_read_channel(channel_id));

create policy "own blocks" on public.blocks for select to authenticated using (blocker = auth.uid());
create policy "block" on public.blocks for insert to authenticated with check (blocker = auth.uid() and blocked <> auth.uid());
create policy "unblock" on public.blocks for delete to authenticated using (blocker = auth.uid());

create policy "own reports or admin" on public.reports for select to authenticated using (reporter = auth.uid() or public.is_at_least('admin'));
create policy "report as self" on public.reports for insert to authenticated with check (reporter = auth.uid() and status = 'open' and resolved_by is null);

create policy "audit for admins" on public.audit_log for select to authenticated
  using (public.is_at_least('super_admin') or (actor = auth.uid() and public.is_at_least('admin')));

create policy "settings readable" on public.settings for select to authenticated using (true);

create policy "drafts readable" on public.drafts for select to authenticated
  using (author_id = auth.uid() or public.is_at_least('admin') or status = 'published');
create policy "developers create drafts" on public.drafts for insert to authenticated
  with check (author_id = auth.uid() and status = 'draft' and public.is_at_least('developer'));
create policy "edit own open draft" on public.drafts for update to authenticated
  using (author_id = auth.uid() and status in ('draft', 'rejected') and public.is_at_least('developer'))
  with check (author_id = auth.uid() and status in ('draft', 'rejected'));

-- table privileges: nothing for anonymous visitors; members get exactly the columns they may write
revoke all on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to authenticated;
grant update (display_name, college, dms_open) on public.profiles to authenticated;
grant insert (note) on public.developer_applications to authenticated;
grant insert (rating, difficulty, body, slug) on public.reviews to authenticated;
grant update (rating, difficulty, body) on public.reviews to authenticated;
grant delete on public.reviews to authenticated;
grant insert (title, body, side, track, example) on public.proposals to authenticated;
grant update (title, body, side, track, example) on public.proposals to authenticated;
grant insert, delete on public.proposal_votes to authenticated;
grant insert (target_kind, target_id, body) on public.comments to authenticated;
grant delete on public.comments to authenticated;
grant insert (channel_id, body) on public.messages to authenticated;
grant insert (blocked), delete on public.blocks to authenticated;
grant insert (target_kind, target_id, reason) on public.reports to authenticated;
grant insert (slug, title, content, proposal_id) on public.drafts to authenticated;
grant update (title, content) on public.drafts to authenticated;

-- ---------------------------------------------------------------- reads (SECURITY INVOKER: row-level security applies)
create function public.get_me() returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object(
    'id', p.id, 'display_name', p.display_name, 'college', p.college, 'role', p.role,
    'muted_until', p.muted_until, 'dms_open', p.dms_open,
    'application', (select to_jsonb(a) - 'user_id' from developer_applications a where a.user_id = p.id),
    'solved', coalesce((select jsonb_agg(slug) from progress where user_id = p.id), '[]'))
  from profiles p where p.id = auth.uid()
$$;

create function public.get_settings() returns jsonb language sql stable set search_path = public as $$
  select coalesce(jsonb_object_agg(key, value), '{}') from settings
$$;

create function public.rating_summary() returns jsonb language sql stable set search_path = public as $$
  select coalesce(jsonb_object_agg(slug, jsonb_build_object('avg', round(av, 1), 'n', n)), '{}')
  from (select slug, avg(rating) av, count(*) n from reviews where not hidden group by slug) s
$$;

create function public.list_reviews(p_slug text) returns jsonb language sql stable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'user_id', r.user_id, 'name', p.display_name, 'role', p.role, 'rating', r.rating, 'difficulty', r.difficulty,
    'body', r.body, 'hidden', r.hidden, 'created_at', r.created_at) order by r.created_at desc), '[]')
  from reviews r join profiles p on p.id = r.user_id where r.slug = p_slug
$$;

create function public.list_proposals(p_status text default null) returns jsonb language sql stable set search_path = public as $$
  select coalesce(jsonb_agg(x order by (x ->> 'votes')::int desc, x ->> 'created_at' desc), '[]') from (
    select jsonb_build_object(
      'id', pr.id, 'title', pr.title, 'side', pr.side, 'track', pr.track, 'status', pr.status,
      'author', p.display_name, 'author_id', pr.author_id, 'created_at', pr.created_at, 'hidden', pr.hidden,
      'votes', (select count(*) from proposal_votes v where v.proposal_id = pr.id),
      'voted', exists (select 1 from proposal_votes v where v.proposal_id = pr.id and v.user_id = auth.uid()),
      'comments', (select count(*) from comments c where c.target_kind = 'proposal' and c.target_id = pr.id::text and not c.hidden)) x
    from proposals pr join profiles p on p.id = pr.author_id
    where p_status is null or pr.status::text = p_status) s
$$;

create function public.get_proposal(p_id bigint) returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object(
    'id', pr.id, 'title', pr.title, 'body', pr.body, 'example', pr.example, 'side', pr.side, 'track', pr.track,
    'status', pr.status, 'decision_note', pr.decision_note, 'hidden', pr.hidden, 'created_at', pr.created_at,
    'author', p.display_name, 'author_id', pr.author_id,
    'draft', (select jsonb_build_object('id', d.id, 'slug', d.slug, 'status', d.status) from drafts d where d.id = pr.adopted_draft),
    'votes', (select count(*) from proposal_votes v where v.proposal_id = pr.id),
    'voted', exists (select 1 from proposal_votes v where v.proposal_id = pr.id and v.user_id = auth.uid()),
    'comments', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'body', c.body, 'author', cp.display_name,
        'role', cp.role, 'author_id', c.author_id, 'hidden', c.hidden, 'created_at', c.created_at) order by c.id)
      from comments c join profiles cp on cp.id = c.author_id
      where c.target_kind = 'proposal' and c.target_id = pr.id::text), '[]'))
  from proposals pr join profiles p on p.id = pr.author_id where pr.id = p_id
$$;

create function public.list_channels() returns jsonb language sql stable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'kind', c.kind, 'key', c.key,
    'title', case when c.kind = 'dm' then coalesce((select p.display_name from channel_members m join profiles p on p.id = m.user_id
                   where m.channel_id = c.id and m.user_id <> auth.uid() limit 1), c.title) else c.title end,
    'last_id', (select max(id) from messages m where m.channel_id = c.id)) order by c.kind desc, c.title), '[]')
  from channels c
$$;

create function public.hidden_code_count(p_channel bigint) returns int
language sql stable security definer set search_path = public as $$
  select case when public.code_visible(p_channel) then 0
    else (select count(*)::int from messages where channel_id = p_channel and has_code and not hidden and author_id <> auth.uid()) end
$$;

create function public.list_messages(p_channel bigint, p_after bigint default 0) returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object(
    'messages', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'body', m.body, 'author', p.display_name,
        'author_id', m.author_id, 'role', p.role, 'hidden', m.hidden, 'created_at', m.created_at) order by m.id)
      from (select * from messages where channel_id = p_channel and id > p_after order by id desc limit 200) m
      join profiles p on p.id = m.author_id), '[]'),
    'hidden_code', public.hidden_code_count(p_channel))
$$;


create function public.my_drafts() returns jsonb language sql stable set search_path = public as $$
  select coalesce(jsonb_agg(to_jsonb(d) || jsonb_build_object('author', p.display_name) order by d.updated_at desc), '[]')
  from drafts d join profiles p on p.id = d.author_id
  where d.author_id = auth.uid() or (public.is_at_least('admin') and d.status = 'in_review')
$$;

create function public.list_reports(p_status text default 'open') returns jsonb language sql stable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'target_kind', r.target_kind, 'target_id', r.target_id,
    'reason', r.reason, 'snapshot', r.snapshot, 'status', r.status, 'resolution', r.resolution, 'created_at', r.created_at,
    'reporter', rp.display_name, 'target_author', ta.display_name, 'target_author_id', r.target_author) order by r.id desc), '[]')
  from reports r join profiles rp on rp.id = r.reporter left join profiles ta on ta.id = r.target_author
  where r.status = p_status
$$;

create function public.list_applications() returns jsonb language sql stable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('user_id', a.user_id, 'name', p.display_name, 'college', p.college,
    'note', a.note, 'status', a.status, 'created_at', a.created_at) order by a.created_at), '[]')
  from developer_applications a join profiles p on p.id = a.user_id where a.status = 'pending'
$$;

create function public.list_audit(p_limit int default 100) returns jsonb language sql stable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'action', l.action, 'target', l.target, 'detail', l.detail,
    'actor', p.display_name, 'created_at', l.created_at) order by l.id desc), '[]')
  from (select * from audit_log order by id desc limit p_limit) l left join profiles p on p.id = l.actor
$$;

create function public.find_people(p_query text) returns jsonb language sql stable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'display_name', p.display_name, 'college', p.college, 'role', p.role)
    order by p.display_name), '[]')
  from (select * from profiles where id <> auth.uid() and char_length(p_query) >= 2
        and (display_name ilike '%' || p_query || '%' or college ilike '%' || p_query || '%') limit 20) p
$$;

-- ---------------------------------------------------------------- reads that need elevated access
create function public.list_users(p_query text default '') returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.require_role('admin');
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'display_name', p.display_name, 'college', p.college,
      'role', p.role, 'muted_until', p.muted_until, 'created_at', p.created_at,
      'solved', (select count(*) from progress g where g.user_id = p.id)) order by p.role desc, p.created_at)
    from profiles p where p_query = '' or p.display_name ilike '%' || p_query || '%' or p.college ilike '%' || p_query || '%'), '[]');
end $$;

create function public.challenge_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.require_role('developer');
  return coalesce((select jsonb_object_agg(slug, jsonb_build_object(
      'attempts', attempts, 'people', people, 'solvers', solvers,
      'solve_rate', case when people > 0 then round(100.0 * solvers / people) else 0 end,
      'most_failed', (select f from submissions s2, unnest(s2.failed) f where s2.slug = st.slug group by f order by count(*) desc limit 1),
      'rating', (select round(avg(rating), 1) from reviews r where r.slug = st.slug and not r.hidden),
      'reviews', (select count(*) from reviews r where r.slug = st.slug and not r.hidden)))
    from (select slug, count(*) attempts, count(distinct user_id) people,
            count(distinct user_id) filter (where passed = total and total > 0) solvers
          from submissions group by slug) st), '{}');
end $$;

create function public.platform_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.require_role('admin');
  return jsonb_build_object(
    'users', (select jsonb_object_agg(role, n) from (select role, count(*) n from profiles group by role) r),
    'active_today', (select count(distinct user_id) from submissions where created_at > now() - interval '1 day'),
    'submissions_14d', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'n', n) order by d) from
        (select date_trunc('day', created_at)::date d, count(*) n from submissions
         where created_at > now() - interval '14 days' group by 1) x), '[]'),
    'messages_today', (select count(*) from messages where created_at > now() - interval '1 day'),
    'open_reports', (select count(*) from reports where status = 'open'),
    'drafts_in_review', (select count(*) from drafts where status = 'in_review'),
    'pending_applications', (select count(*) from developer_applications where status = 'pending'),
    'open_proposals', (select count(*) from proposals where status in ('open', 'under_review') and not hidden));
end $$;

-- ---------------------------------------------------------------- actions
create function public.record_submission(p_slug text, p_passed int, p_total int, p_failed text[] default '{}') returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if (select count(*) from submissions where user_id = auth.uid() and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'Too many submissions; wait a minute';
  end if;
  insert into submissions (user_id, slug, passed, total, failed) values (auth.uid(), p_slug, p_passed, p_total, coalesce(p_failed, '{}'));
  if p_total > 0 and p_passed = p_total then
    insert into progress (user_id, slug) values (auth.uid(), p_slug) on conflict do nothing;
  end if;
  return jsonb_build_object('ok', true);
end $$;

create function public.set_user_role(p_target uuid, p_role public.app_role) returns jsonb
language plpgsql security definer set search_path = public as $$
declare old public.app_role; me public.app_role := public.my_role();
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if p_target = auth.uid() then raise exception 'You cannot change your own role'; end if;
  select role into old from profiles where id = p_target for update;
  if old is null then raise exception 'No such user'; end if;
  if (p_role >= 'admin' or old >= 'admin') and me is distinct from 'super_admin' then
    raise exception 'Only a super admin can create, change or remove admins' using errcode = '42501';
  end if;
  if me is null or me < 'admin' then raise exception 'Only admins can change roles' using errcode = '42501'; end if;
  if old = 'super_admin' and p_role <> 'super_admin' and (select count(*) from profiles where role = 'super_admin') <= 1 then
    raise exception 'There must always be at least one super admin';
  end if;
  update profiles set role = p_role where id = p_target;
  if p_role = 'developer' then
    update developer_applications set status = 'approved', decided_by = auth.uid() where user_id = p_target and status = 'pending';
  end if;
  perform public.audit('role.change', p_target::text, jsonb_build_object('from', old, 'to', p_role));
  return jsonb_build_object('ok', true, 'from', old, 'to', p_role);
end $$;

create function public.decide_application(p_user uuid, p_approve boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_role('admin');
  if p_approve then
    return public.set_user_role(p_user, 'developer');
  end if;
  update developer_applications set status = 'declined', decided_by = auth.uid() where user_id = p_user and status = 'pending';
  perform public.audit('application.decline', p_user::text);
  return jsonb_build_object('ok', true);
end $$;

create function public.moderate(p_kind text, p_id text, p_hide boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_role('admin');
  if p_kind = 'message' then update messages set hidden = p_hide where id = p_id::bigint;
  elsif p_kind = 'comment' then update comments set hidden = p_hide where id = p_id::bigint;
  elsif p_kind = 'proposal' then update proposals set hidden = p_hide where id = p_id::bigint;
  elsif p_kind = 'review' then update reviews set hidden = p_hide
    where user_id = split_part(p_id, '/', 1)::uuid and slug = split_part(p_id, '/', 2);
  else raise exception 'Unknown content type %', p_kind; end if;
  perform public.audit(case when p_hide then 'content.hide' else 'content.unhide' end, p_kind || ':' || p_id);
  return jsonb_build_object('ok', true);
end $$;

create function public.mute_user(p_target uuid, p_minutes int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare tr public.app_role;
begin
  perform public.require_role('admin');
  if p_target = auth.uid() then raise exception 'You cannot mute yourself'; end if;
  select role into tr from profiles where id = p_target;
  if tr >= 'admin' and public.my_role() <> 'super_admin' then raise exception 'Only a super admin can mute an admin'; end if;
  update profiles set muted_until = case when p_minutes > 0 then now() + make_interval(mins => p_minutes) end where id = p_target;
  perform public.audit(case when p_minutes > 0 then 'user.mute' else 'user.unmute' end, p_target::text, jsonb_build_object('minutes', p_minutes));
  return jsonb_build_object('ok', true);
end $$;

create function public.resolve_report(p_id bigint, p_resolution text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_role('admin');
  update reports set status = 'resolved', resolution = left(p_resolution, 300), resolved_by = auth.uid() where id = p_id;
  perform public.audit('report.resolve', p_id::text, jsonb_build_object('resolution', p_resolution));
  return jsonb_build_object('ok', true);
end $$;

create function public.set_proposal_status(p_id bigint, p_status public.proposal_status, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_role('developer');
  if p_status = 'adopted' then raise exception 'Use adopt_proposal to adopt'; end if;
  update proposals set status = p_status, decision_note = nullif(left(coalesce(p_note, ''), 500), '') where id = p_id;
  perform public.audit('proposal.' || p_status, p_id::text, jsonb_build_object('note', p_note));
  return jsonb_build_object('ok', true);
end $$;

create function public.adopt_proposal(p_id bigint, p_slug text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare pr proposals; did bigint;
begin
  perform public.require_role('developer');
  select * into pr from proposals where id = p_id for update;
  if pr.id is null then raise exception 'No such proposal'; end if;
  if pr.status = 'adopted' then raise exception 'Already adopted'; end if;
  insert into drafts (slug, title, author_id, proposal_id, content)
    values (p_slug, pr.title, auth.uid(), pr.id,
            jsonb_build_object('summary', left(pr.body, 300), 'scenario', pr.body, 'example', pr.example,
                               'side', pr.side, 'track', pr.track, 'credit', (select display_name from profiles where id = pr.author_id)))
    returning id into did;
  update proposals set status = 'adopted', adopted_draft = did, decision_note = null where id = p_id;
  perform public.audit('proposal.adopt', p_id::text, jsonb_build_object('draft', did, 'slug', p_slug));
  return jsonb_build_object('ok', true, 'draft', did);
end $$;

create function public.submit_draft(p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_role('developer');
  update drafts set status = 'in_review', updated_at = now() where id = p_id and author_id = auth.uid() and status in ('draft', 'rejected');
  if not found then raise exception 'Only your own draft can be sent for review'; end if;
  perform public.audit('draft.submit', p_id::text);
  return jsonb_build_object('ok', true);
end $$;

create function public.review_draft(p_id bigint, p_publish boolean, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_role('admin');
  update drafts set status = case when p_publish then 'published'::draft_status else 'rejected'::draft_status end,
    review_note = nullif(left(coalesce(p_note, ''), 500), ''), updated_at = now()
    where id = p_id and status = 'in_review';
  if not found then raise exception 'That draft is not waiting for review'; end if;
  perform public.audit(case when p_publish then 'draft.publish' else 'draft.reject' end, p_id::text, jsonb_build_object('note', p_note));
  return jsonb_build_object('ok', true);
end $$;

create function public.set_setting(p_key text, p_value jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_role('super_admin');
  if p_key not in ('chat_enabled', 'signups_enabled', 'daily_challenge', 'announcement') then raise exception 'Unknown setting'; end if;
  insert into settings (key, value, updated_at) values (p_key, p_value, now())
    on conflict (key) do update set value = excluded.value, updated_at = now();
  perform public.audit('setting.change', p_key, jsonb_build_object('value', p_value));
  return jsonb_build_object('ok', true);
end $$;

create function public.open_dm(p_other uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare k text; cid bigint; open_ boolean;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if p_other = auth.uid() then raise exception 'That is you'; end if;
  select dms_open into open_ from profiles where id = p_other;
  if open_ is null then raise exception 'No such user'; end if;
  if exists (select 1 from blocks where (blocker = p_other and blocked = auth.uid()) or (blocker = auth.uid() and blocked = p_other)) then
    raise exception 'You cannot message this person';
  end if;
  k := 'dm:' || least(auth.uid()::text, p_other::text) || ':' || greatest(auth.uid()::text, p_other::text);
  select id into cid from channels where key = k;
  if cid is null then
    if not open_ then raise exception 'This person has turned off direct messages'; end if;
    insert into channels (kind, key, title) values ('dm', k, 'Direct message') returning id into cid;
    insert into channel_members (channel_id, user_id) values (cid, auth.uid()), (cid, p_other);
  end if;
  return jsonb_build_object('id', cid);
end $$;

create function public.challenge_channel(p_slug text, p_title text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cid bigint;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if p_slug !~ '^[a-z0-9-]{3,60}$' then raise exception 'Bad challenge id'; end if;
  insert into channels (kind, key, title) values ('challenge', 'challenge:' || p_slug, left(p_title, 80))
    on conflict (key) do nothing;
  select id into cid from channels where key = 'challenge:' || p_slug;
  return jsonb_build_object('id', cid);
end $$;

-- function privileges: members only
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;

-- ---------------------------------------------------------------- seed
insert into public.settings (key, value) values
  ('chat_enabled', 'true'), ('signups_enabled', 'true'),
  ('daily_challenge', '"brute-force-detector"'), ('announcement', '""');
insert into public.channels (kind, key, title) values
  ('track', 'track:networking-basics', 'Networking basics'),
  ('track', 'track:web-security', 'Web security'),
  ('track', 'track:crypto-auth', 'Crypto & auth'),
  ('track', 'track:detection-logs', 'Detection & logs'),
  ('track', 'track:forensics', 'Forensics'),
  ('track', 'track:general', 'General help');

-- realtime for chat (Supabase only)
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;
