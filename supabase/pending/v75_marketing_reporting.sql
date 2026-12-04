create function rt_private.campaign_report() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform rt_private.require_content_admin();
 return coalesce((select jsonb_agg(to_jsonb(s) order by s.campaign,s.code) from (
 select coalesce(o.campaign,'') campaign,o.discount_code code,
 count(*) filter(where o.status='pending_confirmation') pending,
 count(*) filter(where o.status='confirmed') confirmed,
 count(*) filter(where o.status='fulfilled') fulfilled,
 count(*) filter(where o.status='cancelled') cancelled,
 coalesce(sum(o.discount_clp) filter(where o.status='fulfilled'),0) fulfilled_discount_clp,
 coalesce(sum(coalesce((select sum(i.quantity::bigint*i.unit_price_clp) from public.rt_order_items i where i.order_id=o.id),0)-o.discount_clp) filter(where o.status='fulfilled'),0) fulfilled_net_products_clp
 from public.rt_orders o where o.discount_code is not null group by o.campaign,o.discount_code
 ) s),'[]'::jsonb);
end $$;
revoke all on function rt_private.campaign_report() from public,anon,authenticated;
grant execute on function rt_private.campaign_report() to authenticated;
create function public.rt_campaign_report() returns jsonb language sql stable security invoker set search_path='' as $$select rt_private.campaign_report()$$;
revoke all on function public.rt_campaign_report() from public,anon,authenticated;
grant execute on function public.rt_campaign_report() to authenticated;
