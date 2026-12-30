-- SkillDeck 0015: Skill Quest and Industry Project progress saved to the account, so it follows a member from
-- phone to laptop. Run once in the Supabase SQL editor, after 0014. Safe to run on a database that already has data.
--
-- One row per member, kind (quest or project) and item. The app merges what the browser has with what the server
-- has (stages and tickets only ever get added), then saves the result through save_activity. Members read and
-- write only their own rows. This is progress for the member's own convenience: it does not change points.

create table if not exists public.activity_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('quest', 'project')),
  item text not null check (item ~ '^[a-z0-9-]{2,60}$'),
  data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) <= 8000),
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, item)
);
alter table public.activity_progress enable row level security;
drop policy if exists "own activity readable" on public.activity_progress;
create policy "own activity readable" on public.activity_progress for select to authenticated using (user_id = auth.uid());
revoke all on public.activity_progress from public, anon, authenticated;
grant select on public.activity_progress to authenticated;

create or replace function public.my_activity() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'item', item, 'data', data, 'updated_at', updated_at)), '[]')
  from activity_progress where user_id = auth.uid()
$$;

create or replace function public.save_activity(p_kind text, p_item text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if p_kind not in ('quest', 'project') then raise exception 'Kind must be quest or project'; end if;
  if p_item !~ '^[a-z0-9-]{2,60}$' then raise exception 'Bad item id'; end if;
  if jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) > 8000 then raise exception 'Progress must be a small object'; end if;
  if (select count(*) from activity_progress where user_id = auth.uid()) >= 200
     and not exists (select 1 from activity_progress where user_id = auth.uid() and kind = p_kind and item = p_item) then
    raise exception 'Too many saved items';
  end if;
  insert into activity_progress (user_id, kind, item, data, updated_at) values (auth.uid(), p_kind, p_item, p_data, now())
    on conflict (user_id, kind, item) do update set data = excluded.data, updated_at = now();
  return jsonb_build_object('ok', true);
end $$;

revoke execute on function public.my_activity(), public.save_activity(text, text, jsonb) from public, anon;
grant execute on function public.my_activity(), public.save_activity(text, text, jsonb) to authenticated;
