-- P&Q V29: clearer customer status notifications and complete tailoring quotation alerts.
-- Apply in the P&Q DEVELOPMENT Supabase project after V28.
-- This extends the existing V23 notification system; it does not create a second notification table.

begin;

create or replace function public.notify_customer_order_update_v23()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_changes text[] := array[]::text[];
  v_reference text := upper(left(new.id::text, 8));
  v_title text := 'Order update · #' || upper(left(new.id::text, 8));
  v_status_label text;
begin
  if new.user_id is null then
    return new;
  end if;

  if new.status is distinct from old.status then
    v_status_label := case new.status
      when 'pending' then 'Order received'
      when 'confirmed' then 'Order confirmed'
      when 'awaiting_payment' then 'Awaiting payment'
      when 'in_progress' then 'Order being prepared'
      when 'processing' then 'Order being processed'
      when 'ready' then 'Order ready'
      when 'out_for_delivery' then 'Order dispatched / out for delivery'
      when 'delivered' then 'Order delivered'
      when 'cancelled' then 'Order cancelled'
      else 'Order status: ' || initcap(replace(coalesce(new.status, 'updated'), '_', ' '))
    end;
    v_title := v_status_label || ' · #' || v_reference;
    v_changes := array_append(v_changes, v_status_label || '.');
  end if;

  if new.payment_status is distinct from old.payment_status then
    v_changes := array_append(v_changes, 'Payment status: ' || initcap(replace(new.payment_status, '_', ' ')) || '.');
  end if;

  if new.cancellation_status is distinct from old.cancellation_status
     and new.cancellation_status not in ('none', 'withdrawn') then
    if new.cancellation_status = 'approved' then
      v_title := 'Cancellation approved · #' || v_reference;
      v_changes := array_append(v_changes, 'Your cancellation request has been approved.');
    elsif new.cancellation_status = 'rejected' then
      v_title := 'Cancellation declined · #' || v_reference;
      v_changes := array_append(v_changes, 'Your cancellation request was not approved.');
    elsif new.cancellation_status = 'requested' then
      v_title := 'Cancellation request received · #' || v_reference;
      v_changes := array_append(v_changes, 'P&Q has received your cancellation request and will review it.');
    else
      v_changes := array_append(v_changes, 'Cancellation request: ' || initcap(replace(new.cancellation_status, '_', ' ')) || '.');
    end if;
    if coalesce(trim(new.cancellation_admin_note), '') <> '' then
      v_changes := array_append(v_changes, 'P&Q note: ' || left(trim(new.cancellation_admin_note), 900));
    end if;
  end if;

  if cardinality(v_changes) > 0 then
    insert into public.customer_notifications(user_id, title, message, record_type, record_id)
    values (new.user_id, v_title, left(array_to_string(v_changes, E'\\n'), 1900), 'order', new.id);
  end if;
  return new;
end;
$function$;

create or replace function public.notify_customer_tailoring_update_v23()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_changes text[] := array[]::text[];
  v_title text;
  v_reference text := coalesce(new.reference_code, 'Your request');
  v_deposit_percent numeric := coalesce(new.deposit_percent, 30);
  v_balance_percent numeric := coalesce(new.balance_percent, 70);
  v_deposit_amount numeric;
  v_balance_amount numeric;
begin
  if new.user_id is null then
    return new;
  end if;

  if new.status is distinct from old.status then
    v_changes := array_append(v_changes, 'Request status: ' || initcap(replace(new.status, '_', ' ')) || '.');
  end if;

  if new.deposit_status is distinct from old.deposit_status then
    v_changes := array_append(v_changes, 'Deposit status: ' || initcap(replace(new.deposit_status, '_', ' ')) || '.');
  end if;

  if new.quoted_amount_kes is distinct from old.quoted_amount_kes
     and new.quoted_amount_kes is not null then
    v_deposit_amount := round(new.quoted_amount_kes * v_deposit_percent / 100, 2);
    v_balance_amount := round(new.quoted_amount_kes * v_balance_percent / 100, 2);
    if old.quoted_amount_kes is null then
      v_title := 'Tailoring quotation issued · ' || v_reference;
      v_changes := array_append(v_changes,
        'Your quotation is KSh ' || to_char(new.quoted_amount_kes, 'FM999,999,999,990.00') ||
        '. Deposit (' || v_deposit_percent || '%): KSh ' || to_char(v_deposit_amount, 'FM999,999,999,990.00') ||
        '. Balance (' || v_balance_percent || '%): KSh ' || to_char(v_balance_amount, 'FM999,999,999,990.00') || '.');
    else
      v_title := 'Tailoring quotation updated · ' || v_reference;
      v_changes := array_append(v_changes,
        'Your revised quotation is KSh ' || to_char(new.quoted_amount_kes, 'FM999,999,999,990.00') ||
        '. Deposit (' || v_deposit_percent || '%): KSh ' || to_char(v_deposit_amount, 'FM999,999,999,990.00') ||
        '. Balance (' || v_balance_percent || '%): KSh ' || to_char(v_balance_amount, 'FM999,999,999,990.00') || '.');
    end if;
  end if;

  if new.customer_message_sent_at is distinct from old.customer_message_sent_at
     and new.customer_message_sent_at is not null then
    v_changes := array_append(
      v_changes,
      'Message from P&Q: ' || left(coalesce(nullif(trim(new.customer_message), ''), 'The P&Q team has sent you an update.'), 1200)
    );
  end if;

  if cardinality(v_changes) > 0 then
    insert into public.customer_notifications(user_id, title, message, record_type, record_id)
    values (
      new.user_id,
      coalesce(v_title, 'Tailoring update · ' || v_reference),
      left(array_to_string(v_changes, E'\\n'), 1900),
      'tailoring',
      new.id
    );
  end if;
  return new;
end;
$function$;

drop trigger if exists v23_customer_tailoring_update_notification on public.tailoring_requests;
create trigger v23_customer_tailoring_update_notification
  after update of status, deposit_status, customer_message_sent_at, quoted_amount_kes
  on public.tailoring_requests
  for each row
  execute function public.notify_customer_tailoring_update_v23();

comment on function public.notify_customer_order_update_v23() is
  'V29: creates customer alerts for order progress, payment updates, and cancellation decisions.';
comment on function public.notify_customer_tailoring_update_v23() is
  'V29: creates customer alerts for tailoring status, deposit, sent messages, and quotation issue or revision.';

commit;
