-- Synthetic staging only, never production prices.
create table rt_private.wholesale_price_imports (
 source_catalog text not null, sku text not null, source_page smallint not null,
 listed_price_clp integer not null, price_role text not null, tax_basis text not null default 'unconfirmed',
 source_min_total_units integer, imported_at timestamptz default now(), primary key(source_catalog,sku)
);
alter table rt_private.wholesale_price_imports enable row level security;
revoke all on table rt_private.wholesale_price_imports from public,anon,authenticated;
insert into rt_private.wholesale_price_imports(source_catalog,sku,source_page,listed_price_clp,price_role) values
 ('remotoys_2026_v0_10','BC1043',1,11900,'proposed_wholesale_sale'),
 ('remotoys_2026_v0_10','555-46',2,23800,'proposed_wholesale_sale'),
 ('remotoys_2026_v0_10','NO.628E',3,10000,'proposed_wholesale_sale'),
 ('bm_2025','8054E',1,10000,'historical_reference'),
 ('bm_2025','BC1043',2,12500,'historical_reference');
-- Equal-to-retail fixture must not become an offer.
insert into rt_private.wholesale_price_imports(source_catalog,sku,source_page,listed_price_clp,price_role)
select 'bm_2025',sku,3,price_clp,'historical_reference' from public.rt_products where sku='HD270';
