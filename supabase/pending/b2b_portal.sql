-- B2B foundation. Data values stay in the private import staging, never in Git.
-- Fixed commercial policy: CLP gross (VAT included), 10 mixed units, one approved price per SKU; Remotoys first, BM fallback only at initial import.
create table rt_private.b2b_config (
 singleton boolean primary key default true check(singleton),
 version bigint not null default 1 check(version>0),
 minimum_units integer not null default 10 check(minimum_units between 1 and 4950)
);
insert into rt_private.b2b_config(singleton) values(true);
create table rt_private.b2b_prices (
 sku text primary key references public.rt_products(sku),
 gross_clp integer not null check(gross_clp between 1 and 100000000),
 source text not null check(source in ('remotoys_catalog','bm_catalog_import','manual')),
 active boolean not null default true,
 updated_at timestamptz not null default now()
);
create table rt_private.b2b_members (
 user_id uuid primary key references auth.users(id) on delete cascade,
 customer_id uuid not null references public.rt_customers(id),
 active boolean not null default true,
 updated_at timestamptz not null default now()
);
create table rt_private.b2b_changes (
 id bigint generated always as identity primary key,
 actor uuid, action text not null, entity text not null,
 details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
do $$declare t text;begin
 foreach t in array array['b2b_config','b2b_prices','b2b_members','b2b_changes'] loop
 execute format('alter table rt_private.%I enable row level security',t);
 execute format('revoke all on table rt_private.%I from public,anon,authenticated',t);
 if exists(select 1 from pg_roles where rolname='service_role') then execute format('revoke all on table rt_private.%I from service_role',t);end if;
 end loop;
end$$;
update rt_private.wholesale_price_imports set tax_basis='gross' where source_catalog='remotoys_2026_v0_10';
-- Keep the original BM rows historical; copy only the unmatched values into the approved list.
-- The new list's IVA treatment is a Remotoys policy, not a claim about the original BM PDF.
with preferred as (
 select distinct on (w.sku) w.sku,w.listed_price_clp,w.source_catalog
 from rt_private.wholesale_price_imports w
 where (w.source_catalog='remotoys_2026_v0_10' and w.price_role='proposed_wholesale_sale')
 or (w.source_catalog='bm_2025' and w.price_role='historical_reference')
 order by w.sku,case when w.source_catalog='remotoys_2026_v0_10' then 0 else 1 end
)
insert into rt_private.b2b_prices(sku,gross_clp,source)
select w.sku,w.listed_price_clp,case when w.source_catalog='remotoys_2026_v0_10' then 'remotoys_catalog' else 'bm_catalog_import' end
from preferred w join public.rt_products p on p.sku=w.sku and p.active
where w.listed_price_clp>0 and w.listed_price_clp<p.price_clp
and not exists(select 1 from public.rt_retired_skus r where upper(r.sku)=upper(w.sku));
-- Private helper: returns only sale fields; never exposed to client roles directly.
create function rt_private.b2b_visible_products()
returns table(sku text,name text,category text,gross_clp integer,image text,availability text)
language sql stable security invoker set search_path='' as $$
 select p.sku,p.name,c.name,b.gross_clp,
 coalesce((select a.path from public.rt_product_images a where a.sku=p.sku and a.path ~ '^assets/productos/[A-Za-z0-9._-]+[.]webp$' and a.path !~ '^assets/productos/UP-' order by a.position limit 1),'assets/product-placeholder.svg'),
 case when i.sku is null then 'unknown' when i.on_hand-i.reserved>0 then 'available' else 'sold_out' end
 from rt_private.b2b_prices b join public.rt_products p on p.sku=b.sku
 join public.rt_categories c on c.id=p.category_id left join public.rt_inventory i on i.sku=p.sku
 where b.active and p.active and c.active and b.gross_clp<p.price_clp and not exists(select 1 from public.rt_retired_skus r where upper(r.sku)=upper(p.sku))
$$;
revoke all on function rt_private.b2b_visible_products() from public,anon,authenticated;
create function rt_private.b2b_customer() returns uuid language plpgsql stable security invoker set search_path='' as $$
declare cid uuid;
begin
 if auth.uid() is null then raise exception 'B2B access required' using errcode='42501';end if;
 select m.customer_id into cid from rt_private.b2b_members m
 join public.rt_customers c on c.id=m.customer_id and c.active
 join auth.users u on u.id=m.user_id and u.email_confirmed_at is not null
 where m.user_id=auth.uid() and m.active
 and not exists(select 1 from public.rt_admin_members a where a.user_id=m.user_id);
 if cid is null then raise exception 'B2B access required' using errcode='42501';end if;
 return cid;
end$$;
revoke all on function rt_private.b2b_customer() from public,anon,authenticated;
create function rt_private.b2b_catalog() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare cid uuid;
begin
 cid:=rt_private.b2b_customer();
 return (select jsonb_build_object('version',c.version,'minimum_units',c.minimum_units,'tax_basis','gross','currency','CLP','customer_name',(select name from public.rt_customers where id=cid),'products',
 coalesce((select jsonb_agg(to_jsonb(p) order by p.category,p.name,p.sku) from rt_private.b2b_visible_products() p),'[]'::jsonb))
 from rt_private.b2b_config c where c.singleton);
end$$;
create function rt_private.b2b_quote(p_version bigint,p_items jsonb) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare cid uuid; cfg rt_private.b2b_config%rowtype; q jsonb; units integer; gross bigint; net bigint; lines jsonb; found_count integer; bad boolean;
begin
 cid:=rt_private.b2b_customer();
 select * into strict cfg from rt_private.b2b_config where singleton;
 if p_version is distinct from cfg.version then raise exception 'price list changed';end if;
 if p_items is null or jsonb_typeof(p_items)<>'array' then raise exception 'invalid items';end if;
 if jsonb_array_length(p_items) not between 1 and 50 then raise exception 'invalid items';end if;
 if exists(select 1 from jsonb_array_elements(p_items) x where jsonb_typeof(x)<>'object' or coalesce(x->>'sku','') !~ '^[A-Z0-9][A-Z0-9._-]{0,63}$' or coalesce(x->>'quantity','') !~ '^[1-9][0-9]?$' or jsonb_typeof(x->'quantity') is distinct from 'number' or (x-'sku'-'quantity')<>'{}'::jsonb) then raise exception 'invalid line';end if;
 if (select count(distinct x->>'sku') from jsonb_array_elements(p_items) x)<>jsonb_array_length(p_items) then raise exception 'duplicate sku';end if;
 select sum((x->>'quantity')::integer) into units from jsonb_array_elements(p_items) x;
 if units<cfg.minimum_units then raise exception 'minimum units not met';end if;
 with requested as (select x->>'sku' as sku,(x->>'quantity')::integer as qty from jsonb_array_elements(p_items) x)
 select count(*),coalesce(sum(p.gross_clp::bigint*r.qty),0),
 coalesce(jsonb_agg(jsonb_build_object('sku',p.sku,'name',p.name,'quantity',r.qty,'unit_gross_clp',p.gross_clp,'line_gross_clp',p.gross_clp::bigint*r.qty,'availability',p.availability) order by p.sku),'[]'::jsonb),
 coalesce(bool_or(p.availability='sold_out' or (i.sku is not null and i.on_hand-i.reserved<r.qty)),false)
 into found_count,gross,lines,bad from requested r join rt_private.b2b_visible_products() p on p.sku=r.sku left join public.rt_inventory i on i.sku=r.sku;
 if found_count<>jsonb_array_length(p_items) or bad then raise exception 'product or quantity unavailable';end if;
 net:=round(gross::numeric/1.19)::bigint;
 return jsonb_build_object('version',cfg.version,'customer_name',(select name from public.rt_customers where id=cid),'units',units,'net_clp',net,'vat_clp',gross-net,'gross_clp',gross,'shipping_clp',null,'lines',lines,'state','quote_only','availability_requires_confirmation',true);
end$$;
-- Owner-only administration, MFA enforced by existing team guard.
create function rt_private.b2b_admin_state() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform rt_private.require_team_owner();
 return jsonb_build_object('version',(select version from rt_private.b2b_config where singleton),
 'prices',coalesce((select jsonb_agg(jsonb_build_object('sku',p.sku,'name',p.name,'retail_clp',p.price_clp,'gross_clp',case when b.active then b.gross_clp end,'bm_reference_clp',w.listed_price_clp,'price_issue',case when b.active and b.gross_clp>=p.price_clp then 'not_below_retail' when b.sku is null or not b.active then 'missing' else null end) order by p.sku)
 from public.rt_products p left join rt_private.b2b_prices b on b.sku=p.sku left join rt_private.wholesale_price_imports w on w.sku=p.sku and w.source_catalog='bm_2025' where p.active and not exists(select 1 from public.rt_retired_skus r where upper(r.sku)=upper(p.sku))),'[]'::jsonb),
 'customers',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name) order by name,id) from public.rt_customers where active),'[]'::jsonb),
 'members',coalesce((select jsonb_agg(jsonb_build_object('user_id',m.user_id,'customer_id',m.customer_id,'customer_name',c.name,'email',u.email,'active',m.active and c.active) order by c.name,u.email) from rt_private.b2b_members m join public.rt_customers c on c.id=m.customer_id join auth.users u on u.id=m.user_id),'[]'::jsonb));
end$$;
create function rt_private.b2b_set_price(p_sku text,p_gross_clp integer,p_expected_version bigint) returns bigint language plpgsql security definer set search_path='' as $$
declare v bigint; old_price integer;
begin
 perform rt_private.require_team_owner();
 select version into strict v from rt_private.b2b_config where singleton for update;
 if p_expected_version is distinct from v then raise exception 'price list changed';end if;
 if p_sku is null or not exists(select 1 from public.rt_products p join public.rt_categories c on c.id=p.category_id where p.sku=p_sku and p.active and c.active and not exists(select 1 from public.rt_retired_skus r where upper(r.sku)=upper(p.sku))) then raise exception 'invalid sku';end if;
 if p_gross_clp is not null and p_gross_clp not between 1 and 100000000 then raise exception 'invalid price';end if;
 if p_gross_clp is not null and not exists(select 1 from public.rt_products where sku=p_sku and price_clp>p_gross_clp) then raise exception 'wholesale must be below retail';end if;
 select gross_clp into old_price from rt_private.b2b_prices where sku=p_sku and active;
 if old_price is not distinct from p_gross_clp then return v;end if;
 if p_gross_clp is null then update rt_private.b2b_prices set active=false,updated_at=now() where sku=p_sku;
 else insert into rt_private.b2b_prices(sku,gross_clp,source,active) values(p_sku,p_gross_clp,'manual',true) on conflict(sku) do update set gross_clp=excluded.gross_clp,source='manual',active=true,updated_at=now();end if;
 update rt_private.b2b_config set version=version+1 where singleton returning version into v;
 insert into rt_private.b2b_changes(actor,action,entity,details) values(auth.uid(),'set_price',p_sku,jsonb_build_object('previous_gross',old_price,'new_gross',p_gross_clp,'version',v));
 return v;
end$$;
create function rt_private.b2b_set_member(p_email text,p_customer_id uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare uid uuid;
begin
 perform rt_private.require_team_owner();
 if p_email is null or length(btrim(p_email)) not between 3 and 254 or p_customer_id is null then raise exception 'invalid membership';end if;
 if not exists(select 1 from public.rt_customers where id=p_customer_id and active) then raise exception 'invalid customer';end if;
 select id into strict uid from auth.users where lower(email)=lower(btrim(p_email)) and email_confirmed_at is not null;
 if exists(select 1 from public.rt_admin_members where user_id=uid) then raise exception 'staff account cannot be B2B member';end if;
 insert into rt_private.b2b_members(user_id,customer_id,active) values(uid,p_customer_id,true)
 on conflict(user_id) do update set customer_id=excluded.customer_id,active=true,updated_at=now();
 insert into rt_private.b2b_changes(actor,action,entity,details) values(auth.uid(),'grant_member',uid::text,jsonb_build_object('customer_id',p_customer_id));
 return uid;
end$$;
create function rt_private.b2b_revoke_member(p_user_id uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
 perform rt_private.require_team_owner();
 update rt_private.b2b_members set active=false,updated_at=now() where user_id=p_user_id and active;
 if not found then return false;end if;
 insert into rt_private.b2b_changes(actor,action,entity) values(auth.uid(),'revoke_member',p_user_id::text);
 return true;
end$$;
-- Public RPC wrappers are invoker-only; authorization is rechecked on every private call.
create function public.rt_b2b_catalog() returns jsonb language sql stable security invoker set search_path='' as $$select rt_private.b2b_catalog()$$;
create function public.rt_b2b_quote(p_version bigint,p_items jsonb) returns jsonb language sql stable security invoker set search_path='' as $$select rt_private.b2b_quote(p_version,p_items)$$;
create function public.rt_b2b_admin_state() returns jsonb language sql stable security invoker set search_path='' as $$select rt_private.b2b_admin_state()$$;
create function public.rt_b2b_set_price(p_sku text,p_gross_clp integer,p_expected_version bigint) returns bigint language sql security invoker set search_path='' as $$select rt_private.b2b_set_price(p_sku,p_gross_clp,p_expected_version)$$;
create function public.rt_b2b_set_member(p_email text,p_customer_id uuid) returns uuid language sql security invoker set search_path='' as $$select rt_private.b2b_set_member(p_email,p_customer_id)$$;
create function public.rt_b2b_revoke_member(p_user_id uuid) returns boolean language sql security invoker set search_path='' as $$select rt_private.b2b_revoke_member(p_user_id)$$;
do $$declare f text;begin
 foreach f in array array['b2b_catalog()','b2b_quote(bigint,jsonb)','b2b_admin_state()','b2b_set_price(text,integer,bigint)','b2b_set_member(text,uuid)','b2b_revoke_member(uuid)'] loop
 execute 'revoke all on function rt_private.'||f||' from public,anon,authenticated';
 execute 'revoke all on function public.rt_'||f||' from public,anon,authenticated';
 execute 'grant execute on function rt_private.'||f||' to authenticated';
 execute 'grant execute on function public.rt_'||f||' to authenticated';
 end loop;
end$$;
grant usage on schema rt_private to authenticated;
