begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"aal":"aal1"}',true);
do $$begin
 begin perform public.rt_logistics_inventory();raise exception 'AAL1 logistics access';exception when insufficient_privilege then null;end;
 begin perform public.rt_bulk_sku_update('[]');raise exception 'AAL1 bulk access';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
select public.rt_bulk_sku_update('[{"sku":"BC1043","weight_kg":2,"height_cm":25,"width_cm":30,"length_cm":40,"logistics_version":null,"stock":5,"stock_version":null},{"sku":"9502E","weight_kg":4,"height_cm":10,"width_cm":10,"length_cm":10,"logistics_version":null}]');
select public.rt_save_shipping_tier('Valparaíso','Viña del Mar',8,3500,null,true);
select public.rt_save_shipping_tier('Valparaíso','Viña del Mar',20,7500,null,true);
select public.rt_save_shipping_tier('Valparaíso','Valparaíso',20,8000,null,true);
do $$declare q jsonb; p jsonb;begin
 select x into p from jsonb_array_elements(public.rt_logistics_inventory()) x where x->>'sku'='BC1043';
 if (p->>'billable_kg')::numeric<>7.5 then raise exception 'volumetric weight';end if;
 select x into p from jsonb_array_elements(public.rt_logistics_inventory()) x where x->>'sku'='9502E';
 if (p->>'billable_kg')::numeric<>4 then raise exception 'actual weight';end if;
 begin perform public.rt_bulk_sku_update('[{"sku":"BC1043","weight_kg":1,"height_cm":1,"width_cm":1,"length_cm":1,"logistics_version":null}]');raise exception 'stale accepted';exception when raise_exception then if sqlerrm not like 'stale logistics:%' then raise;end if;end;
 begin perform public.rt_bulk_sku_update('[{"sku":"BC1043","stock":0,"stock_version":null}]');raise exception 'stale stock accepted';exception when raise_exception then if sqlerrm not like 'stale stock:%' then raise;end if;end;
 begin perform public.rt_bulk_sku_update('[{"sku":"BC1043","reserved":0}]');raise exception 'reserved mutation accepted';exception when raise_exception then if sqlerrm<>'unknown SKU field' then raise;end if;end;
 begin perform public.rt_bulk_sku_update('[{"sku":"BC1043","weight_kg":1,"logistics_version":null}]');raise exception 'partial dimensions accepted';exception when raise_exception then if sqlerrm not like 'invalid package dimensions:%' then raise;end if;end;
end $$;
reset role;
set local role anon;
do $$declare q jsonb;begin
 q:=public.rt_commercial_quote('[{"sku":"BC1043","quantity":1}]','','VALPARAISO','VINA DEL MAR','delivery');
 if (q->>'billable_kg')::numeric<>7.5 or q->>'shipping'<>'3500' or q->>'shipping_status'<>'quoted' then raise exception 'weight tier / normalized commune';end if;
 q:=public.rt_commercial_quote('[{"sku":"BC1043","quantity":2},{"sku":"9502E","quantity":1}]','','Valparaíso','Viña del Mar','delivery');
 if (q->>'billable_kg')::numeric<>19 or q->>'shipping'<>'7500' then raise exception 'multi-SKU weight';end if;
 q:=public.rt_commercial_quote('[{"sku":"BC1043","quantity":3}]','','Valparaíso','Viña del Mar','delivery');
 if q->>'shipping' is not null or q->>'shipping_status'<>'no_tariff' then raise exception 'out of tier not pending';end if;
 q:=public.rt_commercial_quote('[{"sku":"NO.16106","quantity":1}]','','Valparaíso','Viña del Mar','delivery');
 if q->>'shipping' is not null or q->>'shipping_status'<>'missing_dimensions' then raise exception 'missing measurements';end if;
 begin perform public.rt_logistics_inventory();raise exception 'anonymous logistics access';exception when insufficient_privilege then null;end;
 begin perform public.rt_bulk_sku_update('[]');raise exception 'anonymous bulk write';exception when insufficient_privilege then null;end;
 begin perform public.rt_save_shipping_tier('Valparaíso','Viña del Mar',8,0,null,true);raise exception 'anonymous tariff write';exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role authenticated;
do $$declare r jsonb; original integer;begin
 select x into r from jsonb_array_elements(public.rt_logistics_inventory()) x where x->>'sku'='BC1043';
 original:=(r->>'price_clp')::integer;
 begin perform public.rt_bulk_sku_update(jsonb_build_array(jsonb_build_object('sku','BC1043','price_clp',12345,'product_version',r->'product_version'),jsonb_build_object('sku','ZZZ-UNKNOWN','stock',1,'stock_version',null)));raise exception 'unknown SKU accepted';exception when raise_exception then if sqlerrm not like 'unknown SKU:%' then raise;end if;end;
 if (select price_clp from public.rt_products where sku='BC1043')<>original then raise exception 'partial batch committed';end if;
end $$;
rollback;
