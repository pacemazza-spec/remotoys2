-- Structured homepage content. Private tables, explicit draft/publish and optimistic concurrency.
create table rt_private.home_content(
 id boolean primary key default true check(id),
 draft jsonb not null default '{}'::jsonb,
 published jsonb not null default '{}'::jsonb,
 version bigint not null default 1,
 updated_at timestamptz not null default now()
);
alter table rt_private.home_content enable row level security;
revoke all on rt_private.home_content from public,anon,authenticated;
insert into rt_private.home_content(id) values(true);
create function rt_private.require_content_admin() returns void language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or (auth.jwt()->>'aal') is distinct from 'aal2' or not exists(select 1 from public.rt_admin_members where user_id=auth.uid() and role in ('owner','admin')) then raise exception 'administrator MFA required' using errcode='42501';end if;
end $$;
create function rt_private.valid_home_content(p jsonb) returns boolean language plpgsql stable set search_path='' as $$
declare k text; v jsonb;
begin
 if p is null or jsonb_typeof(p)<>'object' or octet_length(p::text)>12000 then return false;end if;
 if exists(select 1 from jsonb_object_keys(p) as keys(k) where keys.k not in ('title','lead','cta','hero_sku','hero_photo','featured_skus','feature_sku','sections')) then return false;end if;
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
 return true;
exception when others then return false;
end $$;
create function rt_private.home_editor() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform rt_private.require_content_admin();
 return (select jsonb_build_object('draft',draft,'published',published,'version',version,'updated_at',updated_at) from rt_private.home_content where id);
end $$;
create function rt_private.save_home_content(p_expected bigint,p_content jsonb,p_publish boolean) returns jsonb language plpgsql security definer set search_path='' as $$
declare old_row rt_private.home_content%rowtype; next_row rt_private.home_content%rowtype;
begin
 perform rt_private.require_content_admin();
 if not rt_private.valid_home_content(p_content) then raise exception 'invalid homepage';end if;
 select * into strict old_row from rt_private.home_content where id for update;
 if old_row.version is distinct from p_expected then raise exception 'stale homepage';end if;
 -- Only product identifiers, never arbitrary URLs, scripts or raw HTML.
 if exists(select 1 from (select p_content->>'hero_sku' sku union all select p_content->>'feature_sku' union all select jsonb_array_elements_text(coalesce(p_content->'featured_skus','[]'::jsonb))) x where coalesce(x.sku,'')<>'' and not exists(select 1 from public.rt_products p where p.sku=x.sku and p.active)) then raise exception 'unknown or inactive product';end if;
 update rt_private.home_content set draft=p_content,published=case when p_publish is true then p_content else published end,version=version+1,updated_at=clock_timestamp() where id returning * into next_row;
 insert into public.rt_audit_log(actor,action,entity,entity_id,before_data,after_data) values(auth.uid(),case when p_publish is true then 'publish' else 'save_draft' end,'rt_home_content','home',jsonb_build_object('version',old_row.version,'published',old_row.published),jsonb_build_object('version',next_row.version,'draft',next_row.draft,'published',next_row.published));
 return jsonb_build_object('draft',next_row.draft,'published',next_row.published,'version',next_row.version,'updated_at',next_row.updated_at);
end $$;
create function rt_private.storefront_home() returns jsonb language sql stable security definer set search_path='' as $$select published from rt_private.home_content where id$$;
revoke all on function rt_private.require_content_admin(),rt_private.valid_home_content(jsonb),rt_private.home_editor(),rt_private.save_home_content(bigint,jsonb,boolean),rt_private.storefront_home() from public,anon,authenticated;
grant execute on function rt_private.home_editor(),rt_private.save_home_content(bigint,jsonb,boolean) to authenticated;
grant execute on function rt_private.storefront_home() to anon,authenticated;
create function public.rt_home_editor() returns jsonb language sql stable security invoker set search_path='' as $$select rt_private.home_editor()$$;
create function public.rt_save_home_content(p_expected bigint,p_content jsonb,p_publish boolean) returns jsonb language sql security invoker set search_path='' as $$select rt_private.save_home_content(p_expected,p_content,p_publish)$$;
create function public.rt_storefront_home() returns jsonb language sql stable security invoker set search_path='' as $$select rt_private.storefront_home()$$;
revoke all on function public.rt_home_editor(),public.rt_save_home_content(bigint,jsonb,boolean),public.rt_storefront_home() from public,anon,authenticated;
grant execute on function public.rt_home_editor(),public.rt_save_home_content(bigint,jsonb,boolean) to authenticated;
grant execute on function public.rt_storefront_home() to anon,authenticated;
