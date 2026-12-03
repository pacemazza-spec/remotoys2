create or replace function public.rt_prepare_catalog() returns uuid language plpgsql security invoker set search_path='' as $$
declare data jsonb; release_id uuid; n integer; invalid boolean; collision boolean;
begin
 if (select auth.jwt()->>'aal') is distinct from 'aal2' or not exists(select 1 from public.rt_admin_members where user_id=(select auth.uid()) and role='owner') then raise exception 'MFA owner required' using errcode='42501'; end if;
 -- One MVCC statement builds and validates the same consistent snapshot.
 with active_products as (
 select p.*,c.name category_name,c.active category_active,c.sort_order,
 coalesce((select jsonb_agg(i.path order by i.position) from public.rt_product_images i where i.sku=p.sku),'[]'::jsonb) paths
 from public.rt_products p join public.rt_categories c on c.id=p.category_id where p.active
 ), slug_counts as (
 select slug,count(*) n from (select distinct category_id,trim(both '-' from regexp_replace(lower(translate(category_name,'ÁÉÍÓÚÜÑáéíóúüñ','AEIOUUNaeiouun')),'[^a-z0-9]+','-','g')) slug from active_products) q group by slug
 )
 select jsonb_build_object('schema_version',1,'products',jsonb_agg(jsonb_build_object('sku',p.sku,'nombre',p.name,'descripcion',p.description,'destacado',p.highlight,'precio',p.price_clp,'categoria',p.category_name,'caracteristicas',p.features,'incluye',p.included,'imagenes',p.paths) order by p.sort_order,p.category_id,p.sku)),
 count(*)::integer,coalesce(bool_or(not p.category_active or char_length(trim(p.description))=0 or jsonb_array_length(p.paths) not between 1 and 12 or exists(select 1 from public.rt_retired_skus r where r.sku=p.sku)),false),
 exists(select 1 from slug_counts where slug='' or slug_counts.n>1)
 into data,n,invalid,collision from active_products p;
 if n<1 or n>200 then raise exception 'Catalog must contain 1 to 200 active products'; end if;
 if invalid then raise exception 'Active products require an active category, description and 1 to 12 images; retired SKUs are forbidden'; end if;
 if collision then raise exception 'Conflicting category URLs'; end if;
 insert into public.rt_catalog_releases(payload) values(data) returning id into release_id;
 return release_id;
end $$;