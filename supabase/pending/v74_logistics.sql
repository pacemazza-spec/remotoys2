-- Per-SKU package dimensions, mass updates and destination weight tiers.
-- Weight in kg and package dimensions in cm. Missing measurements never imply free shipping.
create table rt_private.sku_logistics(
 sku text primary key references public.rt_products(sku) on delete restrict,
 weight_kg numeric(12,3) not null check(weight_kg>0 and weight_kg<=1000),
 height_cm numeric(12,3) not null check(height_cm>0 and height_cm<=300),
 width_cm numeric(12,3) not null check(width_cm>0 and width_cm<=300),
 length_cm numeric(12,3) not null check(length_cm>0 and length_cm<=300),
 updated_at timestamptz not null default clock_timestamp()
);
create table rt_private.shipping_weight_tiers(
 region text not null check(length(region) between 1 and 80),
 commune text not null check(length(commune) between 1 and 80),
 max_kg numeric(12,3) not null check(max_kg>0 and max_kg<=100000),
 fee_clp integer not null check(fee_clp between 0 and 100000000),
 free_from_clp integer check(free_from_clp>0),
 active boolean not null default false,
 primary key(region,commune,max_kg)
);
alter table rt_private.sku_logistics enable row level security;
alter table rt_private.shipping_weight_tiers enable row level security;
revoke all on rt_private.sku_logistics,rt_private.shipping_weight_tiers from public,anon,authenticated;
create function rt_private.destination_key(p text) returns text language sql immutable set search_path='' as $$
 select translate(lower(regexp_replace(btrim(coalesce(p,'')),'[[:space:]]+',' ','g')),'áéíóúüñ’','aeiouun''')
$$;
create function rt_private.logistics_inventory() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform rt_private.require_content_admin();
 return coalesce((select jsonb_agg(jsonb_build_object('sku',p.sku,'name',p.name,'price_clp',p.price_clp,'cost_clp',p.cost_clp,'product_version',p.updated_at,'stock',i.on_hand,'reserved',coalesce(i.reserved,0),'stock_version',i.updated_at,'weight_kg',l.weight_kg,'height_cm',l.height_cm,'width_cm',l.width_cm,'length_cm',l.length_cm,'logistics_version',l.updated_at,'volumetric_kg',l.height_cm*l.width_cm*l.length_cm/4000,'billable_kg',greatest(l.weight_kg,l.height_cm*l.width_cm*l.length_cm/4000)) order by p.sku) from public.rt_products p left join public.rt_inventory i on i.sku=p.sku left join rt_private.sku_logistics l on l.sku=p.sku),'[]'::jsonb);
end $$;
create function rt_private.bulk_sku_update(p_rows jsonb) returns integer language plpgsql security definer set search_path='' as $$
declare x jsonb; p public.rt_products%rowtype; i public.rt_inventory%rowtype; l rt_private.sku_logistics%rowtype; k text; n integer:=0; has_dims boolean; new_stock integer; new_price integer; new_cost integer;
begin
 perform rt_private.require_content_admin();
 if p_rows is null or jsonb_typeof(p_rows)<>'array' or octet_length(p_rows::text)>200000 then raise exception 'invalid batch';end if;
 if jsonb_array_length(p_rows) not between 1 and 500 then raise exception 'invalid batch size';end if;
 if exists(select 1 from jsonb_array_elements(p_rows) as row_value(v) where jsonb_typeof(row_value.v)<>'object' or coalesce(row_value.v->>'sku','') !~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$') then raise exception 'invalid SKU';end if;
 if (select count(distinct row_value.v->>'sku') from jsonb_array_elements(p_rows) as row_value(v))<>jsonb_array_length(p_rows) then raise exception 'duplicate SKU';end if;
 for x in select value from jsonb_array_elements(p_rows) order by value->>'sku' loop
  if exists(select 1 from jsonb_object_keys(x) keys(k) where keys.k not in ('sku','weight_kg','height_cm','width_cm','length_cm','stock','price_clp','cost_clp','logistics_version','stock_version','product_version')) then raise exception 'unknown SKU field';end if;
  select * into p from public.rt_products where sku=x->>'sku' for update;
  if not found then raise exception 'unknown SKU: %',x->>'sku';end if;
  if exists(select 1 from public.rt_retired_skus r where upper(r.sku)=upper(p.sku)) then raise exception 'retired SKU';end if;
  has_dims:=x ?| array['weight_kg','height_cm','width_cm','length_cm'];
  if not has_dims and not (x ?| array['stock','price_clp','cost_clp']) then raise exception 'empty SKU update';end if;
  if has_dims then
   foreach k in array array['weight_kg','height_cm','width_cm','length_cm'] loop
    if jsonb_typeof(x->k) is distinct from 'number' or coalesce(x->>k,'') !~ '^[0-9]+([.][0-9]{1,3})?$' or (x->>k)::numeric<=0 or (x->>k)::numeric>(case when k='weight_kg' then 1000 else 300 end) then raise exception 'invalid package dimensions: %',p.sku;end if;
   end loop;
   select * into l from rt_private.sku_logistics where sku=p.sku for update;
   if not (x ? 'logistics_version') or l.updated_at is distinct from (x->>'logistics_version')::timestamptz then raise exception 'stale logistics: %',p.sku;end if;
   insert into rt_private.sku_logistics(sku,weight_kg,height_cm,width_cm,length_cm)
   values(p.sku,(x->>'weight_kg')::numeric,(x->>'height_cm')::numeric,(x->>'width_cm')::numeric,(x->>'length_cm')::numeric)
   on conflict(sku) do update set weight_kg=excluded.weight_kg,height_cm=excluded.height_cm,width_cm=excluded.width_cm,length_cm=excluded.length_cm,updated_at=clock_timestamp();
   insert into public.rt_audit_log(actor,action,entity,entity_id,before_data,after_data) values(auth.uid(),'upsert','rt_sku_logistics',p.sku,to_jsonb(l),jsonb_build_object('weight_kg',x->'weight_kg','height_cm',x->'height_cm','width_cm',x->'width_cm','length_cm',x->'length_cm'));
  end if;
  if x ? 'stock' then
   if jsonb_typeof(x->'stock') is distinct from 'number' or coalesce(x->>'stock','') !~ '^[0-9]{1,10}$' or (x->>'stock')::numeric>2147483647 then raise exception 'invalid stock';end if;
   new_stock:=(x->>'stock')::integer;
   select * into i from public.rt_inventory where sku=p.sku for update;
   if not (x ? 'stock_version') or i.updated_at is distinct from (x->>'stock_version')::timestamptz then raise exception 'stale stock: %',p.sku;end if;
   if new_stock<coalesce(i.reserved,0) then raise exception 'stock below reserved: %',p.sku;end if;
   if i.sku is null then insert into public.rt_inventory(sku,on_hand) values(p.sku,new_stock);else update public.rt_inventory set on_hand=new_stock where sku=p.sku;end if;
  end if;
  if x ?| array['price_clp','cost_clp'] then
   if not (x ? 'product_version') or p.updated_at is distinct from (x->>'product_version')::timestamptz then raise exception 'stale product: %',p.sku;end if;
   new_price:=p.price_clp;new_cost:=p.cost_clp;
   foreach k in array array['price_clp','cost_clp'] loop
    if x ? k then
     if jsonb_typeof(x->k) is distinct from 'number' or coalesce(x->>k,'') !~ '^[0-9]{1,10}$' or (x->>k)::numeric>2147483647 or (k='price_clp' and (x->>k)::numeric<1) then raise exception 'invalid price or cost';end if;
     if k='price_clp' then new_price:=(x->>k)::integer;else new_cost:=(x->>k)::integer;end if;
    end if;
   end loop;
   update public.rt_products set price_clp=new_price,cost_clp=new_cost where sku=p.sku;
  end if;
  n:=n+1;
 end loop;
 return n;
end $$;
create function rt_private.save_shipping_tier(p_region text,p_commune text,p_max_kg numeric,p_fee_clp integer,p_free_from_clp integer,p_active boolean) returns void language plpgsql security definer set search_path='' as $$
declare r text:=rt_private.destination_key(p_region); c text:=rt_private.destination_key(p_commune);
begin
 perform rt_private.require_content_admin();
 if p_max_kg is null or p_max_kg<>round(p_max_kg,3) then raise exception 'invalid tier';end if;
 insert into rt_private.shipping_weight_tiers(region,commune,max_kg,fee_clp,free_from_clp,active) values(r,c,p_max_kg,p_fee_clp,p_free_from_clp,p_active)
 on conflict(region,commune,max_kg) do update set fee_clp=excluded.fee_clp,free_from_clp=excluded.free_from_clp,active=excluded.active;
 insert into public.rt_audit_log(actor,action,entity,entity_id,after_data) values(auth.uid(),'upsert','rt_shipping_weight_tiers',r||'/'||c||'/'||p_max_kg,jsonb_build_object('fee_clp',p_fee_clp,'active',p_active));
end $$;
create or replace function rt_private.commercial_rules() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform rt_private.require_content_admin();
 return jsonb_build_object('discounts',coalesce((select jsonb_agg(to_jsonb(d) order by code) from rt_private.discount_codes d),'[]'::jsonb),'shipping',coalesce((select jsonb_agg(to_jsonb(s) order by region,commune,max_kg) from rt_private.shipping_weight_tiers s),'[]'::jsonb));
end $$;
create function rt_private.weight_quote(p_items jsonb,p_code text,p_region text,p_commune text,p_mode text) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare q jsonb; w numeric; missing integer; fee bigint; tier rt_private.shipping_weight_tiers%rowtype; state text:='pending';
begin
 if p_mode is null or p_mode not in ('delivery','pickup','manual') then raise exception 'invalid delivery mode';end if;
 q:=rt_private.commercial_quote(p_items,p_code,p_region,p_commune,'manual');
 if p_mode<>'delivery' then return q||jsonb_build_object('billable_kg',null,'shipping_status','pending');end if;
 select count(*) filter(where l.sku is null),sum(greatest(l.weight_kg,l.height_cm*l.width_cm*l.length_cm/4000)*(x->>'quantity')::integer) into missing,w
 from jsonb_array_elements(p_items) x left join rt_private.sku_logistics l on l.sku=x->>'sku';
 if missing>0 then w:=null;state:='missing_dimensions';
 elsif rt_private.destination_key(p_commune)='' then state:='missing_destination';
 else
  select * into tier from rt_private.shipping_weight_tiers where active and region=rt_private.destination_key(p_region) and commune=rt_private.destination_key(p_commune) and max_kg>=w order by max_kg limit 1;
  if found then
   fee:=case when tier.free_from_clp is not null and (q->>'subtotal')::bigint-(q->>'discount')::bigint>=tier.free_from_clp then 0 else tier.fee_clp end;state:='quoted';
  else state:='no_tariff';end if;
 end if;
 return q||jsonb_build_object('billable_kg',w,'shipping_status',state,'shipping',fee,'total',case when fee is null then null else (q->>'subtotal')::bigint-(q->>'discount')::bigint+fee end);
end $$;
revoke all on function rt_private.destination_key(text),rt_private.logistics_inventory(),rt_private.bulk_sku_update(jsonb),rt_private.save_shipping_tier(text,text,numeric,integer,integer,boolean),rt_private.weight_quote(jsonb,text,text,text,text) from public,anon,authenticated;
grant execute on function rt_private.logistics_inventory(),rt_private.bulk_sku_update(jsonb),rt_private.save_shipping_tier(text,text,numeric,integer,integer,boolean) to authenticated;
grant execute on function rt_private.weight_quote(jsonb,text,text,text,text) to anon,authenticated;
create function public.rt_logistics_inventory() returns jsonb language sql stable security invoker set search_path='' as $$select rt_private.logistics_inventory()$$;
create function public.rt_bulk_sku_update(p_rows jsonb) returns integer language sql security invoker set search_path='' as $$select rt_private.bulk_sku_update(p_rows)$$;
create function public.rt_save_shipping_tier(p_region text,p_commune text,p_max_kg numeric,p_fee_clp integer,p_free_from_clp integer,p_active boolean) returns void language sql security invoker set search_path='' as $$select rt_private.save_shipping_tier(p_region,p_commune,p_max_kg,p_fee_clp,p_free_from_clp,p_active)$$;
create or replace function public.rt_commercial_quote(p_items jsonb,p_code text,p_region text,p_commune text,p_mode text) returns jsonb language sql stable security invoker set search_path='' as $$select rt_private.weight_quote(p_items,p_code,p_region,p_commune,p_mode)$$;
revoke all on function public.rt_logistics_inventory(),public.rt_bulk_sku_update(jsonb),public.rt_save_shipping_tier(text,text,numeric,integer,integer,boolean) from public,anon,authenticated;
grant execute on function public.rt_logistics_inventory(),public.rt_bulk_sku_update(jsonb),public.rt_save_shipping_tier(text,text,numeric,integer,integer,boolean) to authenticated;
-- Old flat-rate endpoints must not be callable after the logistics rollout.
revoke all on function public.rt_save_shipping(text,text,integer,integer,boolean),rt_private.save_shipping(text,text,integer,integer,boolean) from public,anon,authenticated;
revoke all on function rt_private.commercial_quote(jsonb,text,text,text,text) from public,anon,authenticated;
