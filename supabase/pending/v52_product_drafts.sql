-- Candidate migration: disposable CI only until explicitly promoted.
begin;
grant insert(sku,name,description,highlight,price_clp,cost_clp,category_id,active,features,included) on public.rt_products to authenticated;
create policy rt_owner_create_draft on public.rt_products for insert to authenticated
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
create trigger rt_products_insert_audit before insert on public.rt_products for each row execute function rt_private.record_change();
commit;
