-- Avoid self-referencing RLS policies. Count limits are enforced outside policy recursion.
alter policy rt_owner_release_insert on public.rt_catalog_releases with check (created_by=(select auth.uid()) and status='prepared' and (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.rt_admin_members where user_id=(select auth.uid()) and role='owner'));
create function rt_private.cap_releases() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(52150);
 if (select count(*) from public.rt_catalog_releases)>=50 then raise exception 'Catalog release limit reached';end if;
 return new;
end $$;
revoke all on function rt_private.cap_releases() from public,anon,authenticated;
create trigger rt_release_cap before insert on public.rt_catalog_releases for each row execute function rt_private.cap_releases();
create function rt_private.image_quota_ok() returns boolean language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or (select auth.jwt()->>'aal') is distinct from 'aal2' or not exists(select 1 from public.rt_admin_members where user_id=auth.uid() and role='owner') then return false; end if;
 return (select count(*) from storage.objects where bucket_id='remotoys-product-images')<400;
end $$;
revoke all on function rt_private.image_quota_ok() from public,anon,authenticated;
grant usage on schema rt_private to authenticated;
grant execute on function rt_private.image_quota_ok() to authenticated;
alter policy rt_image_owner_upload on storage.objects with check (bucket_id='remotoys-product-images' and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$' and (select rt_private.image_quota_ok()));
