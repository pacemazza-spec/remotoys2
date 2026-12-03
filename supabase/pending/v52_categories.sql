-- Candidate migration: disposable CI only until explicitly promoted.
begin;
alter table public.rt_categories add column updated_at timestamptz not null default now();
alter table public.rt_categories add constraint rt_category_name_format check (
 name=btrim(name) and name ~ '^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ][A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ -]{0,79}$'
);
create unique index rt_categories_url_unique on public.rt_categories (
 (btrim(regexp_replace(translate(lower(name),'áéíóúüñ','aeiouun'),'[^a-z0-9]+','-','g'),'-'))
);
grant insert(name),update(name),delete on public.rt_categories to authenticated;
create policy rt_owner_category_insert on public.rt_categories for insert to authenticated with check (
 (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner')
);
create policy rt_owner_category_update on public.rt_categories for update to authenticated using (
 (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner')
) with check (
 (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner')
);
create policy rt_owner_category_delete on public.rt_categories for delete to authenticated using (
 (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner')
);
-- The existing FK rt_products.category_id restricts deletion of referenced categories.
create function rt_private.record_category_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='DELETE' then
  insert into public.rt_audit_log(actor,action,entity,entity_id,before_data,after_data)
  values(auth.uid(),'delete','rt_categories',old.id::text,to_jsonb(old),null);
  return old;
 end if;
 if tg_op='UPDATE' then
  if new.name=old.name then return new; end if;
  new.updated_at=clock_timestamp();
 end if;
 insert into public.rt_audit_log(actor,action,entity,entity_id,before_data,after_data)
 values(auth.uid(),lower(tg_op),'rt_categories',new.id::text,case when tg_op='UPDATE' then to_jsonb(old) else null end,to_jsonb(new));
 return new;
end $$;
revoke all on function rt_private.record_category_change() from public,anon,authenticated;
create trigger rt_categories_audit before insert or update or delete on public.rt_categories for each row execute function rt_private.record_category_change();
commit;
