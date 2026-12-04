create or replace function rt_private.valid_home_content(p jsonb) returns boolean language plpgsql stable set search_path='' as $$
declare k text; v jsonb;
begin
 if p is null or jsonb_typeof(p)<>'object' or octet_length(p::text)>12000 then return false;end if;
 if exists(select 1 from jsonb_object_keys(p) as keys(k) where keys.k not in ('title','lead','cta','hero_sku','hero_photo','featured_skus','feature_sku','sections','hero_banner','hero_banner_alt')) then return false;end if;
 foreach k in array array['title','lead','cta','hero_sku','feature_sku'] loop
  if p ? k and (jsonb_typeof(p->k)<>'string' or length(p->>k)>case k when 'lead' then 400 when 'title' then 100 when 'cta' then 40 else 64 end) then return false;end if;
 end loop;
 if p ? 'hero_photo' and (jsonb_typeof(p->'hero_photo')<>'number' or (p->>'hero_photo') !~ '^(0|[1-9][0-9]?)$' or (p->>'hero_photo')::integer>11) then return false;end if;
 if p ? 'featured_skus' then
  if jsonb_typeof(p->'featured_skus')<>'array' then return false;end if;
  if jsonb_array_length(p->'featured_skus')>12 or exists(select 1 from jsonb_array_elements(p->'featured_skus') x where jsonb_typeof(x)<>'string' or length(x#>>'{}')>64) or (select count(distinct x) from jsonb_array_elements_text(p->'featured_skus') x)<>jsonb_array_length(p->'featured_skus') then return false;end if;
 end if;
 if p ? 'sections' then
  if jsonb_typeof(p->'sections')<>'array' then return false;end if;
  if jsonb_array_length(p->'sections')>5 or exists(select 1 from jsonb_array_elements(p->'sections') x where jsonb_typeof(x)<>'string' or x#>>'{}' not in ('categories','campaign','budget','featured','assistance')) or (select count(distinct x) from jsonb_array_elements_text(p->'sections') x)<>jsonb_array_length(p->'sections') then return false;end if;
 end if;
 if p ? 'hero_banner' and (jsonb_typeof(p->'hero_banner')<>'string' or (p->>'hero_banner'<>'' and (p->>'hero_banner' !~ '^CB-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]webp
exception when others then return false;
end $$;
 or not exists(select 1 from storage.objects where bucket_id='rt-category-banners' and name=p->>'hero_banner')))) then return false;end if;
 if p ? 'hero_banner_alt' and (jsonb_typeof(p->'hero_banner_alt')<>'string' or length(p->>'hero_banner_alt')>160) then return false;end if;
 if coalesce(p->>'hero_banner','')<>'' and length(btrim(coalesce(p->>'hero_banner_alt','')))=0 then return false;end if;
 return true;
exception when others then return false;
end $$;

-- Shared marketing library; draft-only images remain private.
create or replace function rt_private.category_banner_public(p_path text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.rt_categories where active and banner_path=p_path)
 or exists(select 1 from rt_private.home_content where id and published->>'hero_banner'=p_path)
$$;
create function rt_private.media_library() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform rt_private.require_content_admin();
 return coalesce((select jsonb_agg(jsonb_build_object('path',o.name,'public',rt_private.category_banner_public(o.name),'categories',(select count(*) from public.rt_categories c where c.banner_path=o.name),'home_draft',exists(select 1 from rt_private.home_content where id and draft->>'hero_banner'=o.name)) order by o.name) from storage.objects o where o.bucket_id='rt-category-banners' and o.name ~ '^CB-[0-9a-f-]{36}[.]webp$'),'[]'::jsonb);
end $$;
create function rt_private.home_history() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform rt_private.require_content_admin();
 return coalesce((select jsonb_agg(jsonb_build_object('version',r.version,'title',coalesce(r.data->>'title',''),'baseline',r.version=0) order by r.version desc) from (
 select (after_data->>'version')::bigint version,after_data->'published' data from public.rt_audit_log where entity='rt_home_content' and action='publish' and jsonb_typeof(after_data->'published')='object'
 union all select 0::bigint,'{}'::jsonb
 order by version desc limit 30) r),'[]'::jsonb);
end $$;
create function rt_private.restore_home(p_expected bigint,p_version bigint) returns jsonb language plpgsql security definer set search_path='' as $$
declare p jsonb;
begin
 perform rt_private.require_content_admin();
 if p_version=0 then p:='{}'::jsonb;
 else select after_data->'published' into p from public.rt_audit_log where entity='rt_home_content' and action='publish' and after_data->>'version'=p_version::text;end if;
 if p is null then raise exception 'unknown revision';end if;
 -- Save as draft; never change the public page until explicit publication.
 return rt_private.save_home_content(p_expected,p,false);
end $$;
revoke all on function rt_private.media_library(),rt_private.home_history(),rt_private.restore_home(bigint,bigint) from public,anon,authenticated;
grant execute on function rt_private.media_library(),rt_private.home_history(),rt_private.restore_home(bigint,bigint) to authenticated;
create function public.rt_media_library() returns jsonb language sql stable security invoker set search_path='' as $$select rt_private.media_library()$$;
create function public.rt_home_history() returns jsonb language sql stable security invoker set search_path='' as $$select rt_private.home_history()$$;
create function public.rt_restore_home(p_expected bigint,p_version bigint) returns jsonb language sql security invoker set search_path='' as $$select rt_private.restore_home(p_expected,p_version)$$;
revoke all on function public.rt_media_library(),public.rt_home_history(),public.rt_restore_home(bigint,bigint) from public,anon,authenticated;
grant execute on function public.rt_media_library(),public.rt_home_history(),public.rt_restore_home(bigint,bigint) to authenticated;
