begin;
-- A single statement snapshot avoids paginated REST reads and excludes all private fields.
create function public.rt_catalog_publication_snapshot() returns jsonb language plpgsql stable security invoker set search_path='' as $$
begin
 if auth.uid() is null or coalesce(auth.jwt()->>'aal','')<>'aal2' or not exists(select 1 from public.rt_admin_members where user_id=auth.uid() and role='owner') then
  raise exception 'owner MFA required' using errcode='42501';
 end if;
 return jsonb_build_object(
  'products',coalesce((select jsonb_agg(jsonb_build_object(
   'sku',p.sku,'nombre',p.name,'descripcion',p.description,'destacado',p.highlight,
   'precio',p.price_clp,'categoria',c.name,'caracteristicas',p.features,'incluye',p.included,
   'imagenes',coalesce((select jsonb_agg(i.path order by i.position) from public.rt_product_images i where i.sku=p.sku),'[]'::jsonb)
  ) order by p.sku) from public.rt_products p join public.rt_categories c on c.id=p.category_id where p.active),'[]'::jsonb),
  'inactive_skus',coalesce((select jsonb_agg(sku order by sku) from public.rt_products where not active),'[]'::jsonb)
 );
end $$;
revoke all on function public.rt_catalog_publication_snapshot() from public,anon,authenticated;
grant execute on function public.rt_catalog_publication_snapshot() to authenticated;
commit;
