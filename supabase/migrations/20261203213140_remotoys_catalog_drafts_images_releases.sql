-- V5.2: catalog drafts and immutable publication candidates.
-- No storefront reads or commercial records are exposed by this migration.
alter table public.rt_categories add column sort_order integer not null default 100 check(sort_order between 0 and 10000), add column active boolean not null default true, add column updated_at timestamptz not null default now();
update public.rt_categories set sort_order=id::integer*10;
create unique index rt_category_normalized_name on public.rt_categories(lower(trim(name)));
alter table public.rt_categories add constraint rt_category_name_limit check(char_length(trim(name)) between 1 and 80 and name=trim(name));
alter table public.rt_products add constraint rt_product_sku_format check(sku ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$');
alter table public.rt_product_images drop constraint rt_product_images_path_check;
alter table public.rt_product_images add constraint rt_product_images_path_check check(path ~ '^assets/productos/[A-Za-z0-9._-]+\.webp$' or path ~ '^storage/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$');
create table public.rt_catalog_releases (
 id uuid primary key default gen_random_uuid(),
 created_by uuid not null default auth.uid() references auth.users(id),
 created_at timestamptz not null default now(),
 status text not null default 'prepared' check(status in ('prepared','published','superseded','failed')),
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=1048576),
 published_at timestamptz,
 git_commit text
);
alter table public.rt_catalog_releases enable row level security;
revoke all on public.rt_catalog_releases from public,anon,authenticated;
grant select,insert(payload) on public.rt_catalog_releases to authenticated;
create policy rt_owner_release_read on public.rt_catalog_releases for select to authenticated using ((select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members where user_id=(select auth.uid()) and role='owner'));
create policy rt_owner_release_insert on public.rt_catalog_releases for insert to authenticated with check (created_by=(select auth.uid()) and status='prepared' and (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members where user_id=(select auth.uid()) and role='owner') and (select count(*) from public.rt_catalog_releases)<50);
grant insert(name,sort_order,active),update(name,sort_order,active) on public.rt_categories to authenticated;
create policy rt_owner_category_insert on public.rt_categories for insert to authenticated with check ((select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members where user_id=(select auth.uid()) and role='owner'));
create policy rt_owner_category_update on public.rt_categories for update to authenticated using ((select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members where user_id=(select auth.uid()) and role='owner')) with check ((select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members where user_id=(select auth.uid()) and role='owner'));
grant insert(sku,category_id,name,description,highlight,price_clp,cost_clp,active,features,included) on public.rt_products to authenticated;
create policy rt_owner_product_draft_insert on public.rt_products for insert to authenticated with check (not active and (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members where user_id=(select auth.uid()) and role='owner') and not exists(select 1 from public.rt_retired_skus r where r.sku=rt_products.sku));
create trigger rt_products_insert_audit before insert on public.rt_products for each row execute function rt_private.record_change();
create function rt_private.catalog_audit() returns trigger language plpgsql security definer set search_path='' as $$
declare b jsonb; a jsonb; k text;
begin
 if tg_op<>'INSERT' then b:=to_jsonb(old); end if;
 if tg_op='UPDATE' and b=to_jsonb(new) then return new; end if;
 if tg_table_name='rt_categories' and tg_op='UPDATE' then new.updated_at=clock_timestamp(); end if;
 if tg_op<>'DELETE' then a:=to_jsonb(new); end if;
 k:=coalesce(a->>'sku',b->>'sku',a->>'id',b->>'id');
 insert into public.rt_audit_log(actor,action,entity,entity_id,before_data,after_data)
 values(auth.uid(),lower(tg_op),tg_table_name,k,b,a);
 if tg_op='DELETE' then return old; end if;
 return new;
end $$;
revoke all on function rt_private.catalog_audit() from public,anon,authenticated;
create trigger rt_categories_audit before insert or update on public.rt_categories for each row execute function rt_private.catalog_audit();
create trigger rt_product_images_audit after insert or delete on public.rt_product_images for each row execute function rt_private.catalog_audit();
-- Only marketing/product imagery belongs in this public-by-URL bucket.
-- Existing 160 images remain served from the repository.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('remotoys-product-images','remotoys-product-images',true,524288,array['image/webp']);
create policy rt_image_owner_read on storage.objects for select to authenticated using (bucket_id='remotoys-product-images' and (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members where user_id=(select auth.uid()) and role='owner'));
create policy rt_image_owner_upload on storage.objects for insert to authenticated with check (bucket_id='remotoys-product-images' and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$' and (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members where user_id=(select auth.uid()) and role='owner') and (select count(*) from storage.objects where bucket_id='remotoys-product-images')<400);
-- No public write, update, overwrite or delete policies. Files may be detached from
-- drafts without deleting stored objects referenced by past publication candidates.
grant insert(sku,position,path),delete on public.rt_product_images to authenticated;
create policy rt_owner_image_insert on public.rt_product_images for insert to authenticated with check ((select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members where user_id=(select auth.uid()) and role='owner') and position between 1 and 12 and (path ~ '^assets/productos/[A-Za-z0-9._-]+\.webp$' or exists(select 1 from storage.objects o where o.bucket_id='remotoys-product-images' and 'storage/'||o.name=rt_product_images.path)));
create policy rt_owner_image_delete on public.rt_product_images for delete to authenticated using ((select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members where user_id=(select auth.uid()) and role='owner'));
create function public.rt_set_product_images(p_sku text,p_expected text[],p_paths text[]) returns integer language plpgsql security invoker set search_path='' as $$
declare actual text[]; n integer;
begin
 if (select auth.jwt()->>'aal') is distinct from 'aal2' or not exists(select 1 from public.rt_admin_members where user_id=(select auth.uid()) and role='owner') then raise exception 'MFA owner required' using errcode='42501'; end if;
 perform 1 from public.rt_products where sku=p_sku for update;
 if not found then raise exception 'Product not found'; end if;
 select coalesce(array_agg(path order by position),array[]::text[]) into actual from public.rt_product_images where sku=p_sku;
 if actual is distinct from p_expected then raise exception 'Image list changed; reload first'; end if;
 if p_paths is null or cardinality(p_paths)>12 or exists(select 1 from unnest(p_paths) x where x is null) or (select count(distinct x) from unnest(p_paths) x)<>cardinality(p_paths) then raise exception 'Invalid image list'; end if;
 if actual=p_paths then return cardinality(actual); end if;
 delete from public.rt_product_images where sku=p_sku;
 insert into public.rt_product_images(sku,position,path) select p_sku,ordinality::integer,val from unnest(p_paths) with ordinality as u(val,ordinality);
 get diagnostics n=row_count;
 return n;
end $$;
revoke all on function public.rt_set_product_images(text,text[],text[]) from public,anon,authenticated;
grant execute on function public.rt_set_product_images(text,text[],text[]) to authenticated;
create function public.rt_prepare_catalog() returns uuid language plpgsql security invoker set search_path='' as $$
declare data jsonb; release_id uuid; n integer;
begin
 if (select auth.jwt()->>'aal') is distinct from 'aal2' or not exists(select 1 from public.rt_admin_members where user_id=(select auth.uid()) and role='owner') then raise exception 'MFA owner required' using errcode='42501'; end if;
 -- Consistent snapshot; each query uses transaction-local locks against draft changes.
 lock table public.rt_products,public.rt_categories,public.rt_product_images in share mode;
 select count(*) into n from public.rt_products where active;
 if n<1 or n>200 then raise exception 'Catalog must contain 1 to 200 active products'; end if;
 if exists(select 1 from public.rt_products p join public.rt_categories c on c.id=p.category_id where p.active and (not c.active or char_length(trim(p.description))=0 or (select count(*) from public.rt_product_images i where i.sku=p.sku) not between 1 and 12)) then raise exception 'Active products require an active category, description and 1 to 12 images'; end if;
 if exists(select 1 from public.rt_products p join public.rt_retired_skus r on r.sku=p.sku where p.active) then raise exception 'Retired SKU'; end if;
 -- Slug generation matches the current storefront for Spanish category names.
 if exists(select slug from (select trim(both '-' from regexp_replace(lower(translate(name,'ÁÉÍÓÚÜÑáéíóúüñ','AEIOUUNaeiouun')),'[^a-z0-9]+','-','g')) slug from public.rt_categories where active and id in(select category_id from public.rt_products where active)) s group by slug having slug='' or count(*)>1) then raise exception 'Conflicting category URLs'; end if;
 select jsonb_build_object('schema_version',1,'products',jsonb_agg(jsonb_build_object('sku',p.sku,'nombre',p.name,'descripcion',p.description,'destacado',p.highlight,'precio',p.price_clp,'categoria',c.name,'caracteristicas',p.features,'incluye',p.included,'imagenes',(select jsonb_agg(i.path order by i.position) from public.rt_product_images i where i.sku=p.sku)) order by c.sort_order,c.id,p.sku)) into data from public.rt_products p join public.rt_categories c on c.id=p.category_id where p.active;
 insert into public.rt_catalog_releases(payload) values(data) returning id into release_id;
 return release_id;
end $$;
revoke all on function public.rt_prepare_catalog() from public,anon,authenticated;
grant execute on function public.rt_prepare_catalog() to authenticated;
