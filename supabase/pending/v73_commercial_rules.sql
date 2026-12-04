-- Promotions and shipping: private configuration, authoritative server quotes, no live tariffs seeded.
create table rt_private.discount_codes(
 code text primary key check(code ~ '^[A-Z0-9][A-Z0-9_-]{2,31}$'),
 kind text not null check(kind in ('percent','fixed')),
 value integer not null check(value>0 and value<=100000000),
 min_clp integer not null default 0 check(min_clp>=0),
 starts_at timestamptz, ends_at timestamptz, active boolean not null default false,
 campaign text not null default '' check(length(campaign)<=80),
 check(kind<>'percent' or value<=100),check(ends_at is null or starts_at is null or ends_at>starts_at)
);
create table rt_private.shipping_rules(
 region text not null check(length(btrim(region)) between 1 and 80),
 commune text not null default '' check(length(commune)<=80),
 fee_clp integer not null check(fee_clp between 0 and 100000000),
 free_from_clp integer check(free_from_clp>0),
 active boolean not null default false, primary key(region,commune)
);
alter table rt_private.discount_codes enable row level security;
alter table rt_private.shipping_rules enable row level security;
revoke all on rt_private.discount_codes,rt_private.shipping_rules from public,anon,authenticated;
alter table public.rt_orders add column discount_code text,
 add column discount_clp bigint not null default 0 check(discount_clp>=0),
 add column campaign text check(length(campaign)<=80);
grant select(discount_code,discount_clp,campaign) on public.rt_orders to authenticated;

create function rt_private.commercial_rules() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform rt_private.require_content_admin();
 return jsonb_build_object('discounts',coalesce((select jsonb_agg(to_jsonb(d) order by code) from rt_private.discount_codes d),'[]'::jsonb),'shipping',coalesce((select jsonb_agg(to_jsonb(s) order by region,commune) from rt_private.shipping_rules s),'[]'::jsonb));
end $$;
create function rt_private.save_discount(p_code text,p_kind text,p_value integer,p_min_clp integer,p_starts_at timestamptz,p_ends_at timestamptz,p_campaign text,p_active boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 perform rt_private.require_content_admin();
 insert into rt_private.discount_codes(code,kind,value,min_clp,starts_at,ends_at,campaign,active)
 values(upper(btrim(p_code)),p_kind,p_value,p_min_clp,p_starts_at,p_ends_at,btrim(coalesce(p_campaign,'')),p_active)
 on conflict(code) do update set kind=excluded.kind,value=excluded.value,min_clp=excluded.min_clp,starts_at=excluded.starts_at,ends_at=excluded.ends_at,campaign=excluded.campaign,active=excluded.active;
 insert into public.rt_audit_log(actor,action,entity,entity_id,after_data) values(auth.uid(),'upsert','rt_discount_codes',upper(btrim(p_code)),jsonb_build_object('active',p_active,'kind',p_kind,'value',p_value));
end $$;
create function rt_private.save_shipping(p_region text,p_commune text,p_fee_clp integer,p_free_from_clp integer,p_active boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 perform rt_private.require_content_admin();
 insert into rt_private.shipping_rules(region,commune,fee_clp,free_from_clp,active)
 values(lower(btrim(p_region)),lower(btrim(coalesce(p_commune,''))),p_fee_clp,p_free_from_clp,p_active)
 on conflict(region,commune) do update set fee_clp=excluded.fee_clp,free_from_clp=excluded.free_from_clp,active=excluded.active;
 insert into public.rt_audit_log(actor,action,entity,entity_id,after_data) values(auth.uid(),'upsert','rt_shipping_rules',lower(btrim(p_region))||'/'||lower(btrim(coalesce(p_commune,''))),jsonb_build_object('active',p_active,'fee_clp',p_fee_clp,'free_from_clp',p_free_from_clp));
end $$;
create function rt_private.commercial_quote(p_items jsonb,p_code text,p_region text,p_commune text,p_mode text) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare subtotal bigint:=0; rebate bigint:=0; fee bigint; valid_count integer; n integer; code_status text:='none'; d rt_private.discount_codes%rowtype; s rt_private.shipping_rules%rowtype; campaign_name text;
begin
 if p_items is null or jsonb_typeof(p_items)<>'array' or octet_length(p_items::text)>12000 then raise exception 'invalid items';end if;
 n:=jsonb_array_length(p_items);
 if n not between 1 and 20 or length(coalesce(p_code,''))>32 or length(coalesce(p_region,''))>80 or length(coalesce(p_commune,''))>80 or p_mode not in ('delivery','pickup','manual') or p_mode is null then raise exception 'invalid quote';end if;
 if exists(select 1 from jsonb_array_elements(p_items) x where jsonb_typeof(x)<>'object' or coalesce(x->>'sku','') !~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$' or coalesce(x->>'quantity','') !~ '^[1-9][0-9]?$') then raise exception 'invalid line';end if;
 if (select count(distinct x->>'sku') from jsonb_array_elements(p_items) x)<>n then raise exception 'duplicate sku';end if;
 select count(*),coalesce(sum(p.price_clp::bigint*(x->>'quantity')::integer),0) into valid_count,subtotal
 from jsonb_array_elements(p_items) x join public.rt_products p on p.sku=x->>'sku' join public.rt_categories c on c.id=p.category_id
 left join public.rt_inventory i on i.sku=p.sku
 where p.active and c.active and (i.sku is null or i.on_hand-i.reserved>=(x->>'quantity')::integer);
 if valid_count<>n then raise exception 'unavailable item';end if;
 if nullif(btrim(p_code),'') is not null then
  code_status:='invalid';
  select * into d from rt_private.discount_codes where code=upper(btrim(p_code)) and active and (starts_at is null or starts_at<=now()) and (ends_at is null or ends_at>now()) and subtotal>=min_clp;
  if found then rebate:=least(subtotal,case when d.kind='percent' then floor(subtotal::numeric*d.value/100)::bigint else d.value::bigint end);code_status:='applied';campaign_name:=nullif(d.campaign,'');end if;
 end if;
 -- No pickup price or coverage is invented. If no rule matches, fee stays null.
 if p_mode='delivery' then
  select * into s from rt_private.shipping_rules where active and region=lower(btrim(coalesce(p_region,''))) and (commune='' or commune=lower(btrim(coalesce(p_commune,'')))) order by (commune<>'') desc limit 1;
  if found then fee:=case when s.free_from_clp is not null and subtotal-rebate>=s.free_from_clp then 0 else s.fee_clp end;end if;
 end if;
 return jsonb_build_object('subtotal',subtotal,'discount',rebate,'discount_status',code_status,'code',case when code_status='applied' then d.code else null end,'campaign',campaign_name,'shipping',fee,'total',case when fee is null then null else subtotal-rebate+fee end);
end $$;
create function rt_private.create_discounted_order(p_customer_id uuid,p_items jsonb,p_channel text,p_region text,p_commune text,p_shipping_clp integer,p_discount_code text) returns uuid language plpgsql security definer set search_path='' as $$
declare q jsonb; oid uuid; order_subtotal bigint;
begin
 perform rt_private.require_content_admin();
 -- Price snapshot is locked by the existing creation function, then verified.
 oid:=rt_private.create_manual_order(p_customer_id,p_items,p_channel,p_region,p_commune,p_shipping_clp);
 q:=rt_private.commercial_quote(p_items,p_discount_code,p_region,p_commune,'manual');
 if q->>'discount_status'<>'applied' then raise exception 'invalid discount';end if;
 select sum(quantity::bigint*unit_price_clp) into order_subtotal from public.rt_order_items where order_id=oid;
 if order_subtotal<>(q->>'subtotal')::bigint then raise exception 'price changed';end if;
 update public.rt_orders set discount_code=q->>'code',discount_clp=(q->>'discount')::bigint,campaign=q->>'campaign' where id=oid;
 insert into public.rt_audit_log(actor,action,entity,entity_id,after_data) values(auth.uid(),'apply_discount','rt_orders',oid::text,jsonb_build_object('discount_code',q->>'code','discount_clp',q->'discount'));
 return oid;
end $$;
revoke all on function rt_private.commercial_rules(),rt_private.save_discount(text,text,integer,integer,timestamptz,timestamptz,text,boolean),rt_private.save_shipping(text,text,integer,integer,boolean),rt_private.commercial_quote(jsonb,text,text,text,text),rt_private.create_discounted_order(uuid,jsonb,text,text,text,integer,text) from public,anon,authenticated;
grant execute on function rt_private.commercial_rules(),rt_private.save_discount(text,text,integer,integer,timestamptz,timestamptz,text,boolean),rt_private.save_shipping(text,text,integer,integer,boolean),rt_private.create_discounted_order(uuid,jsonb,text,text,text,integer,text) to authenticated;
grant execute on function rt_private.commercial_quote(jsonb,text,text,text,text) to anon,authenticated;
create function public.rt_commercial_rules() returns jsonb language sql stable security invoker set search_path='' as $$select rt_private.commercial_rules()$$;
create function public.rt_save_discount(p_code text,p_kind text,p_value integer,p_min_clp integer,p_starts_at timestamptz,p_ends_at timestamptz,p_campaign text,p_active boolean) returns void language sql security invoker set search_path='' as $$select rt_private.save_discount(p_code,p_kind,p_value,p_min_clp,p_starts_at,p_ends_at,p_campaign,p_active)$$;
create function public.rt_save_shipping(p_region text,p_commune text,p_fee_clp integer,p_free_from_clp integer,p_active boolean) returns void language sql security invoker set search_path='' as $$select rt_private.save_shipping(p_region,p_commune,p_fee_clp,p_free_from_clp,p_active)$$;
create function public.rt_commercial_quote(p_items jsonb,p_code text,p_region text,p_commune text,p_mode text) returns jsonb language sql stable security invoker set search_path='' as $$select rt_private.commercial_quote(p_items,p_code,p_region,p_commune,p_mode)$$;
create function public.rt_create_discounted_order(p_customer_id uuid,p_items jsonb,p_channel text,p_region text,p_commune text,p_shipping_clp integer,p_discount_code text) returns uuid language sql security invoker set search_path='' as $$select rt_private.create_discounted_order(p_customer_id,p_items,p_channel,p_region,p_commune,p_shipping_clp,p_discount_code)$$;
revoke all on function public.rt_commercial_rules(),public.rt_save_discount(text,text,integer,integer,timestamptz,timestamptz,text,boolean),public.rt_save_shipping(text,text,integer,integer,boolean),public.rt_commercial_quote(jsonb,text,text,text,text),public.rt_create_discounted_order(uuid,jsonb,text,text,text,integer,text) from public,anon,authenticated;
grant execute on function public.rt_commercial_rules(),public.rt_save_discount(text,text,integer,integer,timestamptz,timestamptz,text,boolean),public.rt_save_shipping(text,text,integer,integer,boolean),public.rt_create_discounted_order(uuid,jsonb,text,text,text,integer,text) to authenticated;
grant execute on function public.rt_commercial_quote(jsonb,text,text,text,text) to anon,authenticated;

create or replace function public.rt_commerce_summary() returns jsonb language plpgsql stable security invoker set search_path='' as $$
begin
 perform rt_private.require_commerce_owner();
 return jsonb_build_object(
 'customers',(select count(*) from public.rt_customers where active),
 'pending',(select count(*) from public.rt_orders where status='pending_confirmation'),
 'confirmed',(select count(*) from public.rt_orders where status='confirmed'),
 'fulfilled',(select count(*) from public.rt_orders where status='fulfilled'),
 'cancelled',(select count(*) from public.rt_orders where status='cancelled'),
 'fulfilled_clp',coalesce((select sum(coalesce(o.shipping_clp,0)-o.discount_clp+coalesce((select sum(i.quantity::bigint*i.unit_price_clp) from public.rt_order_items i where i.order_id=o.id),0)) from public.rt_orders o where o.status='fulfilled'),0),
 'confirmed_clp',coalesce((select sum(coalesce(o.shipping_clp,0)-o.discount_clp+coalesce((select sum(i.quantity::bigint*i.unit_price_clp) from public.rt_order_items i where i.order_id=o.id),0)) from public.rt_orders o where o.status='confirmed'),0),
 'stock_unknown',(select count(*) from public.rt_products p where p.active and not exists(select 1 from public.rt_inventory i where i.sku=p.sku)),
 'reserved_units',coalesce((select sum(reserved) from public.rt_inventory),0));
end $$;
revoke all on function public.rt_commerce_summary() from public,anon,authenticated;
grant execute on function public.rt_commerce_summary() to authenticated;
