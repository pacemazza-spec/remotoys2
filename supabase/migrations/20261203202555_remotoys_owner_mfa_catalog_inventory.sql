-- V5.1: owner + verified MFA required for every administrative write.
alter table public.rt_products add column cost_clp integer check(cost_clp>=0);
alter table public.rt_audit_log add column before_data jsonb, add column after_data jsonb;
create schema if not exists rt_private;
revoke all on schema rt_private from public,anon,authenticated;
create function rt_private.record_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' and to_jsonb(old)=to_jsonb(new) then return new; end if;
 new.updated_at=clock_timestamp();
 insert into public.rt_audit_log(actor,action,entity,entity_id,before_data,after_data)
 values(auth.uid(),lower(tg_op),tg_table_name,new.sku,case when tg_op='UPDATE' then to_jsonb(old) else null end,to_jsonb(new));
 if tg_table_name='rt_inventory' then
  if tg_op='INSERT' then
   if new.on_hand<>0 then insert into public.rt_inventory_movements(sku,quantity_delta,reason,actor) values(new.sku,new.on_hand,'Conteo inicial',auth.uid()); end if;
  elsif new.on_hand<>old.on_hand then
   insert into public.rt_inventory_movements(sku,quantity_delta,reason,actor) values(new.sku,new.on_hand-old.on_hand,'Ajuste de conteo físico',auth.uid());
  end if;
 end if;
 return new;
end $$;
revoke all on function rt_private.record_change() from public,anon,authenticated;
create trigger rt_products_audit before update on public.rt_products for each row execute function rt_private.record_change();
create trigger rt_inventory_audit before insert or update on public.rt_inventory for each row execute function rt_private.record_change();
grant update(name,description,highlight,price_clp,cost_clp,category_id,active,features,included) on public.rt_products to authenticated;
grant insert(sku,on_hand), update(on_hand) on public.rt_inventory to authenticated;
create policy rt_owner_edit on public.rt_products for update to authenticated
 using ((select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner'))
 with check ((select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner'));
create policy rt_owner_stock_insert on public.rt_inventory for insert to authenticated
 with check ((select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner'));
create policy rt_owner_stock_update on public.rt_inventory for update to authenticated
 using ((select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner'))
 with check ((select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner'));
grant select on public.rt_audit_log,public.rt_inventory_movements to authenticated;
create policy rt_owner_audit on public.rt_audit_log for select to authenticated using ((select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner'));
create policy rt_owner_movements on public.rt_inventory_movements for select to authenticated using ((select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner'));
