-- Candidate migration; apply only after CI and release review.
begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('rt-catalog-drafts','rt-catalog-drafts',false,2097152,array['image/webp']);
create policy rt_catalog_upload on storage.objects for insert to authenticated with check (
 bucket_id='rt-catalog-drafts' and name ~ '^UP-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$'
 and (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner')
);
create policy rt_catalog_download on storage.objects for select to authenticated using (
 bucket_id='rt-catalog-drafts' and (select auth.jwt()->>'aal')='aal2'
 and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner')
);
-- No UPDATE, DELETE or anonymous object policies: uploaded files are immutable.
grant insert(sku,position,path),delete on public.rt_product_images to authenticated;
create policy rt_owner_image_insert on public.rt_product_images for insert to authenticated with check (
 (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner')
 and position between 1 and 12
 and (path !~ '^assets/productos/UP-' or exists(select 1 from storage.objects o where o.bucket_id='rt-catalog-drafts' and o.name=substring(path from 18)))
);
create policy rt_owner_image_delete on public.rt_product_images for delete to authenticated using (
 (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role='owner')
);
create function rt_private.record_image_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='DELETE' then
  insert into public.rt_audit_log(actor,action,entity,entity_id,before_data,after_data)
  values(auth.uid(),'delete','rt_product_images',old.sku,to_jsonb(old),null);return old;
 end if;
 insert into public.rt_audit_log(actor,action,entity,entity_id,before_data,after_data)
 values(auth.uid(),'insert','rt_product_images',new.sku,null,to_jsonb(new));return new;
end $$;
revoke all on function rt_private.record_image_change() from public,anon,authenticated;
create trigger rt_images_audit after insert or delete on public.rt_product_images for each row execute function rt_private.record_image_change();
-- INVOKER: RLS remains authoritative; lock product and compare expected gallery.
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
commit;
