-- Production reconciliation against the five previously applied migrations. Keep existing data and audits.
grant insert(sku,name,description,highlight,price_clp,cost_clp,category_id,active,features,included) on public.rt_products to authenticated;
alter policy rt_owner_product_draft_insert on public.rt_products to authenticated
 with check (
  (select auth.jwt()->>'aal')='aal2'
  and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner')
  and active=false
  and sku ~ '^[A-Z0-9][A-Z0-9._-]{0,63}$'
  and length(trim(name)) between 1 and 250
  and length(trim(description)) between 1 and 4000
  and length(highlight)<=1000
  and not exists(select 1 from public.rt_retired_skus r where upper(r.sku)=upper(rt_products.sku))
 );
create unique index rt_products_sku_case_unique on public.rt_products (upper(sku));


alter table public.rt_categories add constraint rt_category_name_format check (
 name=btrim(name) and name ~ '^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ][A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ -]{0,79}$'
);
create unique index rt_categories_url_unique on public.rt_categories (
 (btrim(regexp_replace(translate(lower(name),'áéíóúüñ','aeiouun'),'[^a-z0-9]+','-','g'),'-'))
);
grant insert(name),update(name),delete on public.rt_categories to authenticated;
create policy rt_owner_category_delete on public.rt_categories for delete to authenticated using (
 (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner')
);
create trigger rt_categories_delete_audit before delete on public.rt_categories for each row execute function rt_private.catalog_audit();

create function rt_private.v53_image_quota_ok() returns boolean language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or (select auth.jwt()->>'aal') is distinct from 'aal2' or not exists(select 1 from public.rt_admin_members where user_id=auth.uid() and role='owner') then return false;end if;
 return (select count(*) from storage.objects where bucket_id='rt-catalog-drafts')<200;
end $$;
revoke all on function rt_private.v53_image_quota_ok() from public,anon,authenticated;
grant usage on schema rt_private to authenticated;
grant execute on function rt_private.v53_image_quota_ok() to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('rt-catalog-drafts','rt-catalog-drafts',false,2097152,array['image/webp']);
create policy rt_catalog_upload on storage.objects for insert to authenticated with check (
 bucket_id='rt-catalog-drafts' and name ~ '^UP-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$'
 and (select rt_private.v53_image_quota_ok())
);
create policy rt_catalog_download on storage.objects for select to authenticated using (
 bucket_id='rt-catalog-drafts' and (select auth.jwt()->>'aal')='aal2'
 and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner')
);
grant insert(sku,position,path),delete on public.rt_product_images to authenticated;
alter policy rt_owner_image_insert on public.rt_product_images to authenticated with check (
 (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner')
 and position between 1 and 12
 and (path !~ '^assets/productos/UP-' or exists(select 1 from storage.objects o where o.bucket_id='rt-catalog-drafts' and o.name=substring(path from 18)))
);
create function public.rt_replace_product_images(p_sku text,p_expected text[],p_paths text[])
returns void language plpgsql security invoker set search_path='' as $$
declare existing text[];
begin
 if auth.uid() is null or coalesce(auth.jwt()->>'aal','')<>'aal2' or not exists(select 1 from public.rt_admin_members where user_id=auth.uid() and role='owner') then raise exception 'owner MFA required' using errcode='42501'; end if;
 if p_expected is null or p_paths is null or cardinality(p_paths)>12 or exists(select 1 from unnest(p_paths) x where x is null or x !~ '^assets/productos/[A-Za-z0-9._-]+\.webp$') or (select count(distinct x) from unnest(p_paths) x)<>cardinality(p_paths) then raise exception 'invalid gallery'; end if;
 perform 1 from public.rt_products where sku=p_sku for update;
 if not found then raise exception 'product missing';end if;
 select coalesce(array_agg(path order by position),array[]::text[]) into existing from public.rt_product_images where sku=p_sku;
 if existing is distinct from p_expected then raise exception 'stale gallery';end if;
 if exists(select 1 from unnest(p_paths) x where not(x=any(existing)) and (x !~ '^assets/productos/UP-' or not exists(select 1 from storage.objects o where o.bucket_id='rt-catalog-drafts' and o.name=substring(x from 18)))) then raise exception 'unknown image';end if;
 if existing=p_paths then return;end if;
 delete from public.rt_product_images where sku=p_sku;
 insert into public.rt_product_images(sku,position,path) select p_sku,ord::integer,path from unnest(p_paths) with ordinality as t(path,ord);
end $$;
revoke all on function public.rt_replace_product_images(text,text[],text[]) from public,anon,authenticated;
grant execute on function public.rt_replace_product_images(text,text[],text[]) to authenticated;
create function public.rt_catalog_publication_snapshot() returns jsonb language plpgsql stable security invoker set search_path='' as $$
begin
 if auth.uid() is null or coalesce(auth.jwt()->>'aal','')<>'aal2' or not exists(select 1 from public.rt_admin_members where user_id=auth.uid() and role='owner') then
  raise exception 'owner MFA required' using errcode='42501';
 end if;
 return jsonb_build_object(
  'products',coalesce((select jsonb_agg(jsonb_build_object(
   'sku',p.sku,'nombre',p.name,'descripcion',p.description,'destacado',p.highlight,
   'precio',p.price_clp,'categoria',c.name,'caracteristicas',p.features,'incluye',p.included,
   'imagenes',coalesce((select jsonb_agg(i.path order by i.position) from public.rt_product_images i where i.sku=p.sku),'[]'::jsonb)
  ) order by p.sku) from public.rt_products p join public.rt_categories c on c.id=p.category_id where p.active),'[]'::jsonb),
  'inactive_skus',coalesce((select jsonb_agg(sku order by sku) from public.rt_products where not active),'[]'::jsonb)
 );
end $$;
revoke all on function public.rt_catalog_publication_snapshot() from public,anon,authenticated;
grant execute on function public.rt_catalog_publication_snapshot() to authenticated;
alter table public.rt_customers add column active boolean not null default true,add column updated_at timestamptz not null default now();
alter table public.rt_customers add constraint rt_customer_name_valid check(length(btrim(name)) between 1 and 160 and name=btrim(name)),
 add constraint rt_customer_contact_valid check((email is null or length(email) between 3 and 254) and (phone is null or length(phone) between 3 and 40));
alter table public.rt_orders add column updated_at timestamptz not null default now();
create index rt_orders_created_idx on public.rt_orders(created_at desc);
grant select on public.rt_customers,public.rt_orders,public.rt_order_items to authenticated;
grant insert(name,email,phone,active),update(name,email,phone,active) on public.rt_customers to authenticated;
create policy rt_owner_customer_read on public.rt_customers for select to authenticated using ((select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner'));
create policy rt_owner_customer_create on public.rt_customers for insert to authenticated with check ((select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner'));
create policy rt_owner_customer_update on public.rt_customers for update to authenticated using ((select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner')) with check ((select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner'));
create policy rt_owner_order_read on public.rt_orders for select to authenticated using ((select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner'));
create policy rt_owner_items_read on public.rt_order_items for select to authenticated using ((select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner'));
create function rt_private.customer_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 new.updated_at=clock_timestamp();
 insert into public.rt_audit_log(actor,action,entity,entity_id,after_data)
 values(auth.uid(),lower(tg_op),'rt_customers',new.id::text,jsonb_build_object('active',new.active));
 return new;
end $$;
revoke all on function rt_private.customer_change() from public,anon,authenticated;
create trigger rt_customer_change before insert or update on public.rt_customers for each row execute function rt_private.customer_change();
create function rt_private.require_commerce_owner() returns void language plpgsql stable security invoker set search_path='' as $$
begin
 if auth.uid() is null or coalesce(auth.jwt()->>'aal','')<>'aal2' or not exists(select 1 from public.rt_admin_members where user_id=auth.uid() and role='owner') then
  raise exception 'owner MFA required' using errcode='42501';
 end if;
end $$;
revoke all on function rt_private.require_commerce_owner() from public,anon,authenticated;
grant usage on schema rt_private to authenticated;
grant execute on function rt_private.require_commerce_owner() to authenticated;

create function rt_private.create_manual_order(p_customer_id uuid,p_items jsonb,p_channel text,p_region text,p_commune text,p_shipping_clp integer)
returns uuid language plpgsql security definer set search_path='' as $$
declare oid uuid; line jsonb; prod public.rt_products%rowtype; sku_value text; qty integer;
begin
 perform rt_private.require_commerce_owner();
 if p_channel is null or p_channel not in ('manual','whatsapp') then raise exception 'invalid channel';end if;
 if length(coalesce(p_region,''))>100 or length(coalesce(p_commune,''))>100 or p_shipping_clp<0 then raise exception 'invalid delivery';end if;
 if p_items is null or jsonb_typeof(p_items)<>'array' then raise exception 'invalid order items';end if;
 if jsonb_array_length(p_items) not between 1 and 20 then raise exception 'invalid order size';end if;
 if exists(select 1 from jsonb_array_elements(p_items) x where jsonb_typeof(x)<>'object' or coalesce(x->>'sku','') !~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$' or coalesce(x->>'quantity','') !~ '^[1-9][0-9]?$') then raise exception 'invalid line';end if;
 if (select count(distinct x->>'sku') from jsonb_array_elements(p_items) x)<>jsonb_array_length(p_items) then raise exception 'duplicate SKU';end if;
 perform 1 from public.rt_customers where id=p_customer_id and active for share;
 if not found then raise exception 'customer not available';end if;
 insert into public.rt_orders(customer_id,status,channel,delivery_region,delivery_commune,shipping_clp)
 values(p_customer_id,'pending_confirmation',p_channel,nullif(btrim(p_region),''),nullif(btrim(p_commune),''),p_shipping_clp) returning id into oid;
 for line in select value from jsonb_array_elements(p_items) order by value->>'sku' loop
  sku_value=line->>'sku';qty=(line->>'quantity')::integer;
  select * into prod from public.rt_products where sku=sku_value and active for share;
  if not found then raise exception 'product not available';end if;
  insert into public.rt_order_items(order_id,sku,name_snapshot,unit_price_clp,quantity) values(oid,sku_value,prod.name,prod.price_clp,qty);
 end loop;
 insert into public.rt_audit_log(actor,action,entity,entity_id,after_data)
 values(auth.uid(),'insert','rt_orders',oid::text,jsonb_build_object('status','pending_confirmation','channel',p_channel));
 return oid;
end $$;
revoke all on function rt_private.create_manual_order(uuid,jsonb,text,text,text,integer) from public,anon,authenticated;
grant execute on function rt_private.create_manual_order(uuid,jsonb,text,text,text,integer) to authenticated;
create function public.rt_create_manual_order(p_customer_id uuid,p_items jsonb,p_channel text,p_region text,p_commune text,p_shipping_clp integer)
returns uuid language sql security invoker set search_path='' as $$
 select rt_private.create_manual_order(p_customer_id,p_items,p_channel,p_region,p_commune,p_shipping_clp)
$$;
revoke all on function public.rt_create_manual_order(uuid,jsonb,text,text,text,integer) from public,anon,authenticated;
grant execute on function public.rt_create_manual_order(uuid,jsonb,text,text,text,integer) to authenticated;
create or replace function rt_private.record_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' and to_jsonb(old)=to_jsonb(new) then return new; end if;
 new.updated_at=clock_timestamp();
 insert into public.rt_audit_log(actor,action,entity,entity_id,before_data,after_data)
 values(auth.uid(),lower(tg_op),tg_table_name,new.sku,case when tg_op='UPDATE' then to_jsonb(old) else null end,to_jsonb(new));
 if tg_table_name='rt_inventory' then
  if tg_op='INSERT' then
   if new.on_hand<>0 then insert into public.rt_inventory_movements(sku,quantity_delta,reason,actor) values(new.sku,new.on_hand,'Conteo inicial',auth.uid()); end if;
  elsif new.on_hand<>old.on_hand then
   insert into public.rt_inventory_movements(sku,quantity_delta,reason,actor)
   values(new.sku,new.on_hand-old.on_hand,case when new.on_hand<old.on_hand and new.on_hand-old.on_hand=new.reserved-old.reserved then 'Salida por pedido' else 'Ajuste de conteo físico' end,auth.uid());
  end if;
 end if;
 return new;
end $$;
revoke all on function rt_private.record_change() from public,anon,authenticated;

create function rt_private.transition_manual_order(p_order_id uuid,p_expected_status text,p_new_status text)
returns void language plpgsql security definer set search_path='' as $$
declare ord public.rt_orders%rowtype; item record; inv public.rt_inventory%rowtype;
begin
 perform rt_private.require_commerce_owner();
 select * into ord from public.rt_orders where id=p_order_id for update;
 if not found or ord.status is distinct from p_expected_status then raise exception 'stale order';end if;
 if p_new_status is null or not ((ord.status='pending_confirmation' and p_new_status in ('confirmed','cancelled')) or (ord.status='confirmed' and p_new_status in ('fulfilled','cancelled'))) then raise exception 'invalid transition';end if;
 if p_new_status='confirmed' and ord.shipping_clp is null then raise exception 'shipping not confirmed';end if;
 if p_new_status='confirmed' or ord.status='confirmed' then
  for item in select sku,quantity from public.rt_order_items where order_id=p_order_id order by sku loop
   if p_new_status='confirmed' then
    perform 1 from public.rt_products where sku=item.sku and active for share;
    if not found then raise exception 'product no longer active';end if;
   end if;
   select * into inv from public.rt_inventory where sku=item.sku for update;
   if not found then raise exception 'unknown stock';end if;
   if p_new_status='confirmed' then
    if inv.on_hand-inv.reserved<item.quantity then raise exception 'insufficient stock';end if;
    update public.rt_inventory set reserved=reserved+item.quantity where sku=item.sku;
   elsif p_new_status='cancelled' then
    if inv.reserved<item.quantity then raise exception 'reservation mismatch';end if;
    update public.rt_inventory set reserved=reserved-item.quantity where sku=item.sku;
   elsif p_new_status='fulfilled' then
    if inv.reserved<item.quantity or inv.on_hand<item.quantity then raise exception 'reservation mismatch';end if;
    update public.rt_inventory set reserved=reserved-item.quantity,on_hand=on_hand-item.quantity where sku=item.sku;
   end if;
  end loop;
 end if;
 update public.rt_orders set status=p_new_status,updated_at=clock_timestamp() where id=p_order_id;
 insert into public.rt_audit_log(actor,action,entity,entity_id,before_data,after_data)
 values(auth.uid(),'update','rt_orders',p_order_id::text,jsonb_build_object('status',ord.status),jsonb_build_object('status',p_new_status));
end $$;
revoke all on function rt_private.transition_manual_order(uuid,text,text) from public,anon,authenticated;
grant execute on function rt_private.transition_manual_order(uuid,text,text) to authenticated;
create function public.rt_transition_manual_order(p_order_id uuid,p_expected_status text,p_new_status text)
returns void language sql security invoker set search_path='' as $$
 select rt_private.transition_manual_order(p_order_id,p_expected_status,p_new_status)
$$;
revoke all on function public.rt_transition_manual_order(uuid,text,text) from public,anon,authenticated;
grant execute on function public.rt_transition_manual_order(uuid,text,text) to authenticated;
create function rt_private.set_manual_shipping(p_order_id uuid,p_expected_updated_at timestamptz,p_shipping_clp integer)
returns void language plpgsql security definer set search_path='' as $$
declare old_cost integer;
begin
 perform rt_private.require_commerce_owner();
 if p_shipping_clp is null or p_shipping_clp<0 then raise exception 'invalid shipping';end if;
 select shipping_clp into old_cost from public.rt_orders where id=p_order_id and status='pending_confirmation' and updated_at=p_expected_updated_at for update;
 if not found then raise exception 'stale or confirmed order';end if;
 update public.rt_orders set shipping_clp=p_shipping_clp,updated_at=clock_timestamp() where id=p_order_id;
 insert into public.rt_audit_log(actor,action,entity,entity_id,before_data,after_data)
 values(auth.uid(),'update','rt_orders',p_order_id::text,jsonb_build_object('shipping_clp',old_cost),jsonb_build_object('shipping_clp',p_shipping_clp));
end $$;
revoke all on function rt_private.set_manual_shipping(uuid,timestamptz,integer) from public,anon,authenticated;
grant execute on function rt_private.set_manual_shipping(uuid,timestamptz,integer) to authenticated;
create function public.rt_set_manual_shipping(p_order_id uuid,p_expected_updated_at timestamptz,p_shipping_clp integer)
returns void language sql security invoker set search_path='' as $$
 select rt_private.set_manual_shipping(p_order_id,p_expected_updated_at,p_shipping_clp)
$$;
revoke all on function public.rt_set_manual_shipping(uuid,timestamptz,integer) from public,anon,authenticated;
grant execute on function public.rt_set_manual_shipping(uuid,timestamptz,integer) to authenticated;

create function public.rt_commerce_summary() returns jsonb language plpgsql stable security invoker set search_path='' as $$
begin
 perform rt_private.require_commerce_owner();
 return jsonb_build_object(
 'customers',(select count(*) from public.rt_customers where active),
 'pending',(select count(*) from public.rt_orders where status='pending_confirmation'),
 'confirmed',(select count(*) from public.rt_orders where status='confirmed'),
 'fulfilled',(select count(*) from public.rt_orders where status='fulfilled'),
 'cancelled',(select count(*) from public.rt_orders where status='cancelled'),
 'fulfilled_clp',coalesce((select sum(coalesce(o.shipping_clp,0)+coalesce((select sum(i.quantity::bigint*i.unit_price_clp) from public.rt_order_items i where i.order_id=o.id),0)) from public.rt_orders o where o.status='fulfilled'),0),
 'confirmed_clp',coalesce((select sum(coalesce(o.shipping_clp,0)+coalesce((select sum(i.quantity::bigint*i.unit_price_clp) from public.rt_order_items i where i.order_id=o.id),0)) from public.rt_orders o where o.status='confirmed'),0),
 'stock_unknown',(select count(*) from public.rt_products p where p.active and not exists(select 1 from public.rt_inventory i where i.sku=p.sku)),
 'reserved_units',coalesce((select sum(reserved) from public.rt_inventory),0));
end $$;
revoke all on function public.rt_commerce_summary() from public,anon,authenticated;
grant execute on function public.rt_commerce_summary() to authenticated;
