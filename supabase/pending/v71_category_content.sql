-- Category merchandising: structured content and independently uploaded banners.
alter table public.rt_categories add column if not exists sort_order integer not null default 0, add column if not exists active boolean not null default true;
-- Hosted V5 already has these columns; fresh CI databases did not.
grant usage on schema rt_private to anon,authenticated;
alter table public.rt_categories add column display_title text not null default '' check(length(display_title)<=100),
 add column description text not null default '' check(length(description)<=500),
 add column banner_path text check(banner_path is null or banner_path ~ '^CB-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]webp$'),
 add column banner_alt text not null default '' check(length(banner_alt)<=160),
 add constraint rt_category_banner_alt check(banner_path is null or length(btrim(banner_alt))>0);
grant insert(name,display_title,description,banner_path,banner_alt,sort_order,active),update(name,display_title,description,banner_path,banner_alt,sort_order,active) on public.rt_categories to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('rt-category-banners','rt-category-banners',false,2097152,array['image/webp']);
create function rt_private.category_banner_quota_ok() returns boolean language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or (auth.jwt()->>'aal') is distinct from 'aal2' or not exists(select 1 from public.rt_admin_members where user_id=auth.uid() and role in ('owner','admin')) then return false;end if;
 return (select count(*) from storage.objects where bucket_id='rt-category-banners')<60;
end $$;
create function rt_private.category_banner_public(p_path text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.rt_categories where active and banner_path=p_path)
$$;
revoke all on function rt_private.category_banner_quota_ok(),rt_private.category_banner_public(text) from public,anon,authenticated;
grant execute on function rt_private.category_banner_quota_ok() to authenticated;
grant execute on function rt_private.category_banner_public(text) to anon,authenticated;
create policy rt_category_banner_upload on storage.objects for insert to authenticated with check(bucket_id='rt-category-banners' and name ~ '^CB-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]webp$' and (select rt_private.category_banner_quota_ok()));
create policy rt_category_banner_staff_read on storage.objects for select to authenticated using(bucket_id='rt-category-banners' and (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role in ('owner','admin')));
create policy rt_category_banner_public_read on storage.objects for select to anon,authenticated using(bucket_id='rt-category-banners' and rt_private.category_banner_public(name));
create function rt_private.check_category_banner() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.sort_order<0 or new.sort_order>9999 then raise exception 'invalid category order';end if;
 if new.banner_path is not null and not exists(select 1 from storage.objects where bucket_id='rt-category-banners' and name=new.banner_path) then raise exception 'unknown category banner';end if;
 return new;
end $$;
revoke all on function rt_private.check_category_banner() from public,anon,authenticated;
create trigger rt_category_banner_validate before insert or update on public.rt_categories for each row execute function rt_private.check_category_banner();
create function rt_private.storefront_categories() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('name',name,'title',display_title,'description',description,'banner',banner_path,'alt',banner_alt,'sort',sort_order) order by sort_order,id),'[]'::jsonb) from public.rt_categories where active
$$;
revoke all on function rt_private.storefront_categories() from public,anon,authenticated;
grant execute on function rt_private.storefront_categories() to anon,authenticated;
create function public.rt_storefront_categories() returns jsonb language sql stable security invoker set search_path='' as $$select rt_private.storefront_categories()$$;
revoke all on function public.rt_storefront_categories() from public,anon,authenticated;
grant execute on function public.rt_storefront_categories() to anon,authenticated;
