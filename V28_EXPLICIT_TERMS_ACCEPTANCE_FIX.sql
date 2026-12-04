-- P&Q V28 correction: record Terms & Policies acceptance only when explicitly submitted.
-- DEVELOPMENT ONLY. Apply to the v13.1-development Supabase project.
-- This migration replaces old RPC signatures, so the matching frontend updates
-- in app.js and account.js must be deployed together.
--
-- Existing rows are not updated. The disabled create_store_order RPC is not changed.

begin;

-- Drop dependent tailoring wrappers first, then the core function.
drop function if exists public.submit_tailoring_request_with_contact_and_address(
  text,text,text,text,text,text,text,date,text,text,text,text
);
drop function if exists public.submit_tailoring_request_with_contact(
  text,text,text,text,text,text,text,date,text,text,text
);
drop function if exists public.submit_tailoring_request(
  text,text,text,text,text,text,text,date,text
);
drop function if exists public.create_customer_order(text,text,text,text,jsonb);

-- Orders: require the explicit checkbox confirmation and stamp the server time.
create function public.create_customer_order(
  p_customer_name text,
  p_phone text,
  p_delivery_address text,
  p_notes text,
  p_items jsonb,
  p_terms_accepted boolean
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_total integer := 0;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty integer;
  v_size text;
begin
  if v_user_id is null then raise exception 'Please sign in before placing an order.'; end if;
  if p_terms_accepted is distinct from true then
    raise exception 'Please accept the Terms & Policies before submitting your order.';
  end if;
  if char_length(trim(coalesce(p_customer_name,''))) not between 2 and 120 then raise exception 'Please enter your full name.'; end if;
  if char_length(trim(coalesce(p_phone,''))) not between 7 and 30 then raise exception 'Please enter a valid phone number.'; end if;
  if char_length(trim(coalesce(p_delivery_address,''))) not between 3 and 500 then raise exception 'Please enter a delivery address or town.'; end if;
  if p_items is null or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>50 then raise exception 'Your bag is empty or contains too many items.'; end if;

  for v_item in select value from jsonb_array_elements(p_items) loop
    begin v_qty := (v_item->>'quantity')::integer;
    exception when others then raise exception 'Invalid item quantity.'; end;
    if v_qty<1 or v_qty>25 then raise exception 'Invalid item quantity.'; end if;
    begin
      select * into v_product from public.products
      where id=(v_item->>'product_id')::uuid and available=true;
    exception when invalid_text_representation then
      raise exception 'Invalid product in your bag.';
    end;
    if not found then raise exception 'One of the selected products is unavailable. Please refresh your bag.'; end if;
    if v_product.stock_quantity is not null and v_product.stock_quantity < v_qty then
      raise exception 'Not enough stock for % (only % remaining). Please update your bag.',
        v_product.name, v_product.stock_quantity;
    end if;
    v_size:=coalesce(v_item->>'size','');
    if cardinality(coalesce(v_product.sizes,array[]::text[]))>0
       and v_size<>'' and not (v_size=any(v_product.sizes)) then
      raise exception 'A selected size is no longer available.';
    end if;
    v_total:=v_total+v_product.price_kes*v_qty;
  end loop;
  if v_total>100000000 then raise exception 'Order total is too high. Please contact the store.'; end if;

  insert into public.orders(
    user_id,customer_name,phone,delivery_address,notes,status,payment_status,
    payment_method,total_kes,terms_accepted_at,terms_policy_version
  )
  values(
    v_user_id,trim(p_customer_name),trim(p_phone),trim(p_delivery_address),
    left(coalesce(p_notes,''),1000),'pending','unpaid','WhatsApp coordination',
    v_total,now(),'P&Q-2026-01'
  )
  returning id into v_order_id;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_qty:=(v_item->>'quantity')::integer;
    v_size:=coalesce(v_item->>'size','');
    update public.products
       set stock_quantity = case when stock_quantity is null then null else stock_quantity - v_qty end
     where id=(v_item->>'product_id')::uuid
       and available=true
       and (stock_quantity is null or stock_quantity>=v_qty)
     returning * into v_product;
    if not found then
      raise exception 'Stock changed while your order was being placed. Please refresh your bag and try again.';
    end if;
    insert into public.order_items(order_id,product_id,product_name,unit_price_kes,quantity,size)
    values(v_order_id,v_product.id,v_product.name,v_product.price_kes,v_qty,v_size);
  end loop;

  return jsonb_build_object('order_id',v_order_id,'total_kes',v_total);
end;
$function$;

revoke all on function public.create_customer_order(text,text,text,text,jsonb,boolean) from public, anon;
grant execute on function public.create_customer_order(text,text,text,text,jsonb,boolean) to authenticated;

-- Core tailoring insert: acceptance is required and stamped at the insert point.
create function public.submit_tailoring_request(
  p_garment_type text,
  p_fabric text,
  p_colour text,
  p_style_preferences text,
  p_measurements text,
  p_reference_image_url text,
  p_special_instructions text,
  p_desired_completion_date date,
  p_country text,
  p_terms_accepted boolean
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_id uuid;
  v_ref text;
begin
  if auth.uid() is null then raise exception 'Please sign in to submit a tailoring request.'; end if;
  if p_terms_accepted is distinct from true then
    raise exception 'Please accept the Terms & Policies before submitting your tailoring request.';
  end if;
  if char_length(trim(coalesce(p_garment_type,''))) not between 2 and 100 then raise exception 'Please specify the garment type.'; end if;
  if p_desired_completion_date is not null and p_desired_completion_date < current_date then raise exception 'The desired completion date must be in the future.'; end if;
  if char_length(coalesce(p_measurements,''))>4000 or char_length(coalesce(p_special_instructions,''))>2000 then raise exception 'Please shorten the measurements or instructions.'; end if;
  v_ref := 'PQ-T-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
  insert into public.tailoring_requests(
    user_id,reference_code,garment_type,fabric,colour,style_preferences,measurements,
    reference_image_url,special_instructions,desired_completion_date,country,
    terms_accepted_at,terms_policy_version
  )
  values(
    auth.uid(),v_ref,trim(p_garment_type),left(coalesce(p_fabric,''),160),
    left(coalesce(p_colour,''),100),left(coalesce(p_style_preferences,''),2000),
    left(coalesce(p_measurements,''),4000),left(coalesce(p_reference_image_url,''),1000),
    left(coalesce(p_special_instructions,''),2000),p_desired_completion_date,
    left(coalesce(p_country,'Kenya'),80),now(),'P&Q-2026-01'
  )
  returning id into v_id;
  return jsonb_build_object('id',v_id,'reference_code',v_ref);
end;
$function$;

revoke all on function public.submit_tailoring_request(text,text,text,text,text,text,text,date,text,boolean) from public, anon;
grant execute on function public.submit_tailoring_request(text,text,text,text,text,text,text,date,text,boolean) to authenticated;

-- Contact wrapper: pass the explicit confirmation down to the core insert.
create function public.submit_tailoring_request_with_contact(
  p_garment_type text,
  p_fabric text,
  p_colour text,
  p_style_preferences text,
  p_measurements text,
  p_reference_image_url text,
  p_special_instructions text,
  p_desired_completion_date date,
  p_country text,
  p_customer_name text,
  p_customer_phone text,
  p_terms_accepted boolean
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_user_id uuid := auth.uid();
  v_email text := auth.jwt()->>'email';
  v_result jsonb;
begin
  if v_user_id is null then raise exception 'Please sign in before submitting a tailoring request.'; end if;
  if p_terms_accepted is distinct from true then
    raise exception 'Please accept the Terms & Policies before submitting your tailoring request.';
  end if;
  if char_length(trim(coalesce(p_customer_name,''))) not between 2 and 120 then raise exception 'Please enter your full name.'; end if;
  if char_length(trim(coalesce(p_customer_phone,''))) not between 7 and 30 then raise exception 'Please enter a valid phone number, including country code where possible.'; end if;
  if char_length(trim(coalesce(v_email,''))) not between 3 and 254 then raise exception 'Your account email could not be verified. Please sign in again.'; end if;

  v_result := public.submit_tailoring_request(
    p_garment_type,p_fabric,p_colour,p_style_preferences,p_measurements,
    p_reference_image_url,p_special_instructions,p_desired_completion_date,
    p_country,p_terms_accepted
  );

  update public.tailoring_requests
  set customer_name=trim(p_customer_name),
      customer_email=lower(trim(v_email)),
      customer_phone=trim(p_customer_phone)
  where user_id=v_user_id and reference_code=v_result->>'reference_code';

  if not found then
    raise exception 'The tailoring request was created but its contact details could not be saved. Please contact the store with your request reference.';
  end if;
  return v_result;
end;
$function$;

revoke all on function public.submit_tailoring_request_with_contact(text,text,text,text,text,text,text,date,text,text,text,boolean) from public, anon;
grant execute on function public.submit_tailoring_request_with_contact(text,text,text,text,text,text,text,date,text,text,text,boolean) to authenticated;

-- Address wrapper: validate address, then pass acceptance through unchanged.
create function public.submit_tailoring_request_with_contact_and_address(
  p_garment_type text,
  p_fabric text,
  p_colour text,
  p_style_preferences text,
  p_measurements text,
  p_reference_image_url text,
  p_special_instructions text,
  p_desired_completion_date date,
  p_country text,
  p_customer_name text,
  p_customer_phone text,
  p_delivery_address text,
  p_terms_accepted boolean
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_user_id uuid := auth.uid();
  v_result jsonb;
begin
  if v_user_id is null then raise exception 'Please sign in before submitting a tailoring request.'; end if;
  if char_length(trim(coalesce(p_delivery_address,''))) not between 3 and 500 then
    raise exception 'Please save your delivery address in My Account before submitting a tailoring request.';
  end if;
  if p_terms_accepted is distinct from true then
    raise exception 'Please accept the Terms & Policies before submitting your tailoring request.';
  end if;

  v_result := public.submit_tailoring_request_with_contact(
    p_garment_type,p_fabric,p_colour,p_style_preferences,p_measurements,
    p_reference_image_url,p_special_instructions,p_desired_completion_date,
    p_country,p_customer_name,p_customer_phone,p_terms_accepted
  );

  update public.tailoring_requests
  set delivery_address=trim(p_delivery_address)
  where user_id=v_user_id and reference_code=v_result->>'reference_code';

  if not found then raise exception 'The request address could not be saved. Please contact P&Q.'; end if;
  return v_result;
end;
$function$;

revoke all on function public.submit_tailoring_request_with_contact_and_address(text,text,text,text,text,text,text,date,text,text,text,text,boolean) from public, anon;
grant execute on function public.submit_tailoring_request_with_contact_and_address(text,text,text,text,text,text,text,date,text,text,text,text,boolean) to authenticated;

-- Change the former automatic stamp into a strict validation guard.
create or replace function public.pq_stamp_terms_acceptance()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $function$
begin
  if new.terms_accepted_at is null
     or new.terms_policy_version is null
     or btrim(new.terms_policy_version) = '' then
    raise exception 'Terms & Policies acceptance is required before this record can be created.';
  end if;
  return new;
end;
$function$;

commit;
