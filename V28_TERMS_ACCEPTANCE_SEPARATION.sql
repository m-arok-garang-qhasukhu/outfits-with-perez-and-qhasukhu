-- P&Q: keep Terms & Policies acceptance separate from customer notes.
-- Run this in the P&Q DEVELOPMENT Supabase SQL Editor before testing the new preview.

begin;

alter table public.orders
  add column if not exists terms_accepted_at timestamptz,
  add column if not exists terms_policy_version text;

alter table public.tailoring_requests
  add column if not exists terms_accepted_at timestamptz,
  add column if not exists terms_policy_version text;

-- Preserve timestamps already embedded by the previous frontend version.
update public.orders
set terms_accepted_at = coalesce(terms_accepted_at, nullif(substring(notes from ' at ([^]]+)'), '')::timestamptz),
    terms_policy_version = coalesce(terms_policy_version, 'P&Q-2026-01')
where notes like '%Terms & Policies accepted:%';

update public.tailoring_requests
set terms_accepted_at = coalesce(terms_accepted_at, nullif(substring(special_instructions from ' at ([^]]+)'), '')::timestamptz),
    terms_policy_version = coalesce(terms_policy_version, 'P&Q-2026-01')
where special_instructions like '%Terms & Policies accepted:%';

-- Remove the old acceptance text, including the literal backslash-n.
update public.orders
set notes = btrim(regexp_replace(replace(coalesce(notes, ''), chr(92) || 'n', ' '), '\\[Terms & Policies accepted:[^]]*\\]', '', 'g'))
where notes like '%Terms & Policies accepted:%';

update public.tailoring_requests
set special_instructions = btrim(regexp_replace(replace(coalesce(special_instructions, ''), chr(92) || 'n', ' '), '\\[Terms & Policies accepted:[^]]*\\]', '', 'g'))
where special_instructions like '%Terms & Policies accepted:%';

create or replace function public.pq_stamp_terms_acceptance()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if new.terms_accepted_at is null then new.terms_accepted_at := now(); end if;
  if new.terms_policy_version is null or btrim(new.terms_policy_version) = '' then new.terms_policy_version := 'P&Q-2026-01'; end if;
  return new;
end;
$$;

drop trigger if exists pq_orders_terms_acceptance on public.orders;
create trigger pq_orders_terms_acceptance before insert on public.orders for each row execute function public.pq_stamp_terms_acceptance();

drop trigger if exists pq_tailoring_terms_acceptance on public.tailoring_requests;
create trigger pq_tailoring_terms_acceptance before insert on public.tailoring_requests for each row execute function public.pq_stamp_terms_acceptance();

comment on column public.orders.terms_accepted_at is 'Timestamp recorded when the required checkout Terms & Policies acceptance was submitted.';
comment on column public.orders.terms_policy_version is 'Terms & Policies version accepted at checkout.';
comment on column public.tailoring_requests.terms_accepted_at is 'Timestamp recorded when the required tailoring Terms & Policies acceptance was submitted.';
comment on column public.tailoring_requests.terms_policy_version is 'Terms & Policies version accepted with the tailoring request.';

commit;
