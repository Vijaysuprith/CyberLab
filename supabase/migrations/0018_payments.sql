-- SkillDeck 0018: online payments for field passes with Razorpay.
-- Run once in the Supabase SQL editor, after 0017. Safe to run on a database that already has data.
--
-- How a payment works (the code is in supabase/functions):
--   1. razorpay-order (signed-in member): works out the price on the server, creates a Razorpay order and a row here.
--   2. The member pays in Razorpay's own checkout window. SkillDeck never sees card or UPI details.
--   3. razorpay-verify (and, as a backup, razorpay-webhook) check Razorpay's signature, then call apply_payment,
--      which gives 30 days on each paid field: from today, or from the current end date if a pass is still running.
-- Only the server functions (service_role) can create payments or apply them. Members read their own payments;
-- the owner and super admins see all of them. The setting `payments_enabled` (off by default) shows the Pay button.

create table if not exists public.payments (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  fields text[] not null check (cardinality(fields) between 1 and 4 and fields <@ array['cyber', 'data', 'dsa', 'cloud']),
  amount_paise int not null check (amount_paise >= 100),
  currency text not null default 'INR' check (currency = 'INR'),
  razorpay_order_id text not null unique,
  razorpay_payment_id text unique,
  status text not null default 'created' check (status in ('created', 'paid', 'failed')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists payments_user on public.payments (user_id, created_at desc);
alter table public.payments enable row level security;
drop policy if exists "own payments readable" on public.payments;
create policy "own payments readable" on public.payments for select to authenticated using (user_id = auth.uid());
revoke all on public.payments from public, anon, authenticated;
grant select on public.payments to authenticated;
grant select, insert, update on public.payments to service_role;
grant usage on sequence public.payments_id_seq to service_role;
grant select, insert, update on public.subscription_fields to service_role;
grant insert on public.audit_log to service_role;
grant usage on sequence public.audit_log_id_seq to service_role;

-- give the paid passes; safe to call twice for the same order (the browser and the webhook may both report it)
-- SECURITY INVOKER on purpose: it runs with the caller's own rights, and only service_role may write payments,
-- passes and the audit log directly, so even a later blanket "grant execute" could not let a member pay themselves.
create or replace function public.apply_payment(p_order_id text, p_payment_id text, p_amount_paise int default null)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare p payments; d text;
begin
  select * into p from payments where razorpay_order_id = p_order_id for update;
  if p.id is null then raise exception 'Unknown order'; end if;
  if p.status = 'paid' then return jsonb_build_object('ok', true, 'already', true, 'fields', p.fields); end if;
  if p_amount_paise is not null and p_amount_paise <> p.amount_paise then raise exception 'Amount does not match the order'; end if;
  update payments set status = 'paid', razorpay_payment_id = p_payment_id, paid_at = now() where id = p.id;
  foreach d in array p.fields loop
    insert into subscription_fields (user_id, domain, status, source, starts_at, ends_at, note, granted_by, updated_at)
      values (p.user_id, d, 'active', 'razorpay', now(), now() + interval '30 days', 'Razorpay ' || p_payment_id, null, now())
    on conflict (user_id, domain) do update set
      ends_at = greatest(case when subscription_fields.status = 'active' then coalesce(subscription_fields.ends_at, now()) else now() end, now()) + interval '30 days',
      starts_at = case when subscription_fields.status = 'active' and (subscription_fields.ends_at is null or subscription_fields.ends_at > now())
        then subscription_fields.starts_at else now() end,
      status = 'active', source = 'razorpay', note = 'Razorpay ' || p_payment_id, updated_at = now();
  end loop;
  insert into audit_log (actor, action, target, detail)
    values (p.user_id, 'pass.paid', p.user_id::text, jsonb_build_object('fields', p.fields, 'amount_paise', p.amount_paise, 'payment', p_payment_id));
  return jsonb_build_object('ok', true, 'already', false, 'fields', p.fields);
end $$;

create or replace function public.my_payments() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('fields', fields, 'amount_paise', amount_paise, 'status', status,
    'created_at', created_at, 'paid_at', paid_at, 'payment_id', razorpay_payment_id) order by created_at desc), '[]')
  from (select * from payments where user_id = auth.uid() order by created_at desc limit 50) x
$$;

create or replace function public.list_payments() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.require_role('super_admin');
  return jsonb_build_object(
    'totals', (select jsonb_build_object(
        'paid', count(*) filter (where status = 'paid'),
        'revenue_paise', coalesce(sum(amount_paise) filter (where status = 'paid'), 0),
        'month_paise', coalesce(sum(amount_paise) filter (where status = 'paid' and paid_at >= date_trunc('month', now())), 0),
        'open', count(*) filter (where status = 'created' and created_at > now() - interval '1 day'))
      from payments),
    'enabled', coalesce((select value from settings where key = 'payments_enabled'), 'false'::jsonb),
    'recent', coalesce((select jsonb_agg(jsonb_build_object('name', pr.display_name, 'fields', x.fields, 'amount_paise', x.amount_paise,
        'status', x.status, 'created_at', x.created_at, 'paid_at', x.paid_at, 'payment_id', x.razorpay_payment_id) order by x.created_at desc)
      from (select * from payments order by created_at desc limit 100) x join profiles pr on pr.id = x.user_id), '[]'));
end $$;

-- the Pay button setting
create or replace function public.set_setting(p_key text, p_value jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_role('super_admin');
  if p_key not in ('chat_enabled', 'signups_enabled', 'daily_challenge', 'daily_challenge_data', 'announcement', 'premium_gate', 'payments_enabled') then
    raise exception 'Unknown setting';
  end if;
  if p_key in ('premium_gate', 'payments_enabled') and jsonb_typeof(p_value) <> 'boolean' then raise exception '% is true or false', p_key; end if;
  insert into settings (key, value, updated_at) values (p_key, p_value, now())
    on conflict (key) do update set value = excluded.value, updated_at = now();
  perform public.audit('setting.change', p_key, jsonb_build_object('value', p_value));
  return jsonb_build_object('ok', true);
end $$;

revoke execute on function public.apply_payment(text, text, int) from public, anon, authenticated;
grant execute on function public.apply_payment(text, text, int) to service_role;
revoke execute on function public.my_payments(), public.list_payments() from public, anon;
grant execute on function public.my_payments(), public.list_payments() to authenticated;
