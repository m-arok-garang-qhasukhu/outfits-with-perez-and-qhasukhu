-- P&Q V26: saved customer delivery profiles and tailoring address snapshots.
-- Apply ONLY to the P&Q Development Supabase project (eoaegoqgrdmwrvxjgbto).

begin;

create table if not exists public.customer_delivery_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  country text not null default 'Kenya',
  region text not null default '',
  city text not null default '',
  neighbourhood text not null default '',
  street_address text not null default '',
  delivery_instructions text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.customer_delivery_profiles enable row level security;
revoke all on public.customer_delivery_profiles from anon, public;
grant select, insert, update on public.customer_delivery_profiles to authenticated;

drop policy if exists "Customers read own delivery profile" on public.customer_delivery_profiles;
create policy "Customers read own delivery profile"
on public.customer_delivery_profiles for select to authenticated
using (user_id = auth.uid());

drop policy if exists "Customers insert own delivery profile" on public.customer_delivery_profiles;
create policy "Customers insert own delivery profile"
on public.customer_delivery_profiles for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists "Customers update own delivery profile" on public.customer_delivery_profiles;
create policy "Customers update own delivery profile"
on public.customer_delivery_profiles for update to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table public.tailoring_requests
  add column if not exists delivery_address text not null default '';

create or replace function public.submit_tailoring_request_with_contact_and_address(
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
  p_delivery_address text
) returns jsonb
language plpgsql
security definer
set search_path=public,pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_result jsonb;
begin
  if v_user_id is null then raise exception 'Please sign in before submitting a tailoring request.'; end if;
  if char_length(trim(coalesce(p_delivery_address,''))) not between 3 and 500 then
    raise exception 'Please save your delivery address in My Account before submitting a tailoring request.';
  end if;

  v_result := public.submit_tailoring_request_with_contact(
    p_garment_type,p_fabric,p_colour,p_style_preferences,p_measurements,
    p_reference_image_url,p_special_instructions,p_desired_completion_date,
    p_country,p_customer_name,p_customer_phone
  );

  update public.tailoring_requests
  set delivery_address=trim(p_delivery_address)
  where user_id=v_user_id and reference_code=v_result->>'reference_code';

  if not found then raise exception 'The request address could not be saved. Please contact P&Q.'; end if;
  return v_result;
end;
$$;

create or replace function public.update_customer_tailoring_request_with_address(
  p_request_id uuid,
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
  p_delivery_address text
) returns jsonb
language plpgsql
security definer
set search_path=public,pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_result jsonb;
begin
  if v_user_id is null then raise exception 'Please sign in before editing a tailoring request.'; end if;
  if char_length(trim(coalesce(p_delivery_address,''))) not between 3 and 500 then
    raise exception 'Please save your delivery address in My Account before updating this request.';
  end if;

  v_result := public.update_customer_tailoring_request(
    p_request_id,p_garment_type,p_fabric,p_colour,p_style_preferences,
    p_measurements,p_reference_image_url,p_special_instructions,
    p_desired_completion_date,p_country,p_customer_name,p_customer_phone
  );

  update public.tailoring_requests
  set delivery_address=trim(p_delivery_address)
  where id=p_request_id and user_id=v_user_id;

  if not found then raise exception 'The request address could not be saved. Please contact P&Q.'; end if;
  return v_result;
end;
$$;

revoke all on function public.submit_tailoring_request_with_contact_and_address(text,text,text,text,text,text,text,date,text,text,text,text) from public,anon;
grant execute on function public.submit_tailoring_request_with_contact_and_address(text,text,text,text,text,text,text,date,text,text,text,text) to authenticated;

revoke all on function public.update_customer_tailoring_request_with_address(uuid,text,text,text,text,text,text,text,date,text,text,text,text) from public,anon;
grant execute on function public.update_customer_tailoring_request_with_address(uuid,text,text,text,text,text,text,text,date,text,text,text,text) to authenticated;

commit;
