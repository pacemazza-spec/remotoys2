-- Public-only storefront read boundary. No grants on administrative data.
create function rt_private.storefront_catalog() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object(
  'sku',p.sku,'nombre',p.name,'descripcion',p.description,'destacado',p.highlight,
  'precio',p.price_clp,'categoria',c.name,'caracteristicas',p.features,'incluye',p.included,
  'imagenes',g.paths,'disponibilidad',case when i.sku is null then 'unknown' when i.on_hand-i.reserved>0 then 'available' else 'sold_out' end
 ) order by c.sort_order,c.id,p.sku),'[]'::jsonb)
 from public.rt_products p
 join public.rt_categories c on c.id=p.category_id
 left join public.rt_inventory i on i.sku=p.sku
 cross join lateral (
  select coalesce(jsonb_agg(a.path order by a.position),'[]'::jsonb) paths
  from public.rt_product_images a where a.sku=p.sku
   and a.path ~ '^assets/productos/[A-Za-z0-9._-]+[.]webp$'
   and (a.path !~ '^assets/productos/UP-' or exists(select 1 from storage.objects o where o.bucket_id='rt-catalog-drafts' and o.name=substring(a.path from 18)))
 ) g
 where p.active and c.active and length(btrim(p.description))>0
 and p.price_clp>0 and jsonb_array_length(g.paths) between 1 and 12
 and not exists(select 1 from public.rt_retired_skus r where upper(r.sku)=upper(p.sku))
$$;
revoke all on function rt_private.storefront_catalog() from public,anon,authenticated;
grant usage on schema rt_private to anon,authenticated;
grant execute on function rt_private.storefront_catalog() to anon,authenticated;
create function public.rt_storefront_catalog() returns jsonb language sql stable security invoker set search_path='' as $$
 select rt_private.storefront_catalog()
$$;
revoke all on function public.rt_storefront_catalog() from public,anon,authenticated;
grant execute on function public.rt_storefront_catalog() to anon,authenticated;
-- Only photos referenced by a public product may be signed/downloaded by anonymous visitors.
-- Never expose draft objects or administrative metadata from the private schema.
create function rt_private.storefront_image_is_public(p_name text) returns boolean language sql stable security definer set search_path='' as $$
 select p_name ~ '^UP-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]webp$'
 and exists(select 1 from public.rt_product_images a
 join public.rt_products p on p.sku=a.sku
 join public.rt_categories c on c.id=p.category_id
 where a.path='assets/productos/'||p_name and p.active and c.active and length(btrim(p.description))>0
 and not exists(select 1 from public.rt_retired_skus r where upper(r.sku)=upper(p.sku)))
$$;
revoke all on function rt_private.storefront_image_is_public(text) from public,anon,authenticated;
grant execute on function rt_private.storefront_image_is_public(text) to anon,authenticated;
create policy rt_public_catalog_image_read on storage.objects for select to anon,authenticated using (
 bucket_id='rt-catalog-drafts' and rt_private.storefront_image_is_public(name)
);
