-- P&Q V27: allow customers to permanently delete only their own orders
-- after an administrator has approved cancellation. A minimal audit record
-- remains available to authorised P&Q admins. Run in P&Q Development only.

begin;

create table if not exists public.order_deletion_audit (
  id bigint generated always as identity primary key,
  order_id uuid not null,
  user_id uuid not null,
  customer_name text not null,
  total_kes integer not null,
  cancellation_reason text,
  cancellation_admin_note text,
  deleted_at timestamptz not null default now(),
  deleted_by uuid not null
);

create index if not exists order_deletion_audit_deleted_at_idx
  on public.order_deletion_audit(deleted_at desc);

alter table public.order_deletion_audit enable row level security;
drop policy if exists "P&Q admins read order deletion audit" on public.order_deletion_audit;
create policy "P&Q admins read order deletion audit"
on public.order_deletion_audit for select to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

revoke all on public.order_deletion_audit from anon, authenticated;
grant select on public.order_deletion_audit to authenticated;
grant usage, select on sequence public.order_deletion_audit_id_seq to authenticated;

create or replace function public.delete_own_approved_cancelled_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Please sign in to delete an order.';
  end if;

  select * into v_order
    from public.orders
   where id = p_order_id
     and user_id = auth.uid()
   for update;

  if not found then
    raise exception 'Order not found.';
  end if;

  if v_order.status <> 'cancelled'
     or v_order.cancellation_status <> 'approved' then
    raise exception 'Only an order with an administrator-approved cancellation can be permanently deleted.';
  end if;

  insert into public.order_deletion_audit (
    order_id, user_id, customer_name, total_kes,
    cancellation_reason, cancellation_admin_note, deleted_by
  ) values (
    v_order.id, v_order.user_id, v_order.customer_name, v_order.total_kes,
    v_order.cancellation_reason, v_order.cancellation_admin_note, auth.uid()
  );

  delete from public.orders where id = v_order.id;
end;
$$;

revoke all on function public.delete_own_approved_cancelled_order(uuid) from public, anon;
grant execute on function public.delete_own_approved_cancelled_order(uuid) to authenticated;

comment on table public.order_deletion_audit is
  'Minimal audit trail for customer-deleted orders whose cancellation was approved by P&Q.';

commit;
