-- Owner-only logical operational export. Not a physical database or media backup.
create function rt_private.operational_backup() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 perform rt_private.require_team_owner();
 result:=jsonb_build_object('format','remotoys-operational-v1','generated_at',now(),'tables',jsonb_build_object(
 'products',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from public.rt_products t),
 'categories',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from public.rt_categories t),
 'inventory',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from public.rt_inventory t),
 'inventory_movements',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from public.rt_inventory_movements t),
 'product_images',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from public.rt_product_images t),
 'retired_skus',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from public.rt_retired_skus t),
 'customers',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from public.rt_customers t),
 'orders',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from public.rt_orders t),
 'order_items',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from public.rt_order_items t),
 'audit',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from public.rt_audit_log t),
 'home_content',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from rt_private.home_content t),
 'discount_codes',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from rt_private.discount_codes t),
 'shipping_weight_tiers',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from rt_private.shipping_weight_tiers t),
 'sku_logistics',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from rt_private.sku_logistics t)
 ));
 if octet_length(result::text)>8388608 then raise exception 'export too large; use administrative database backup';end if;
 return result;
end $$;
create function rt_private.purge_expired_requests() returns integer language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 perform rt_private.require_team_owner();
 delete from rt_private.web_requests where created_at<now()-interval '30 days';
 get diagnostics n=row_count;
 insert into public.rt_audit_log(actor,action,entity,entity_id,after_data) values(auth.uid(),'purge','rt_web_requests','expired',jsonb_build_object('count',n));
 return n;
end $$;
revoke all on function rt_private.operational_backup(),rt_private.purge_expired_requests() from public,anon,authenticated;
grant execute on function rt_private.operational_backup(),rt_private.purge_expired_requests() to authenticated;
create function public.rt_operational_backup() returns jsonb language sql stable security invoker set search_path='' as $$select rt_private.operational_backup()$$;
create function public.rt_purge_expired_requests() returns integer language sql security invoker set search_path='' as $$select rt_private.purge_expired_requests()$$;
revoke all on function public.rt_operational_backup(),public.rt_purge_expired_requests() from public,anon,authenticated;
grant execute on function public.rt_operational_backup(),public.rt_purge_expired_requests() to authenticated;
