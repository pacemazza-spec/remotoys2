begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"aal":"aal1"}',true);
do $test$ begin
 begin perform public.rt_catalog_publication_snapshot();raise exception 'aal1 snapshot';exception when insufficient_privilege then null;end;
end $test$;
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
do $test$ declare s jsonb;begin
 insert into public.rt_products(sku,category_id,name,description,price_clp,cost_clp,active) values('DRAFT-PUBLICATION',1,'Private draft','Private',1000,321,false);
 s=public.rt_catalog_publication_snapshot();
 if jsonb_array_length(s->'products')<>34 or not (s->'inactive_skus' ? 'DRAFT-PUBLICATION') then raise exception 'snapshot parity';end if;
 if s::text like '%cost_clp%' or s::text like '%Private draft%' or s::text like '%source_data%' then raise exception 'private fields in snapshot';end if;
 if jsonb_array_length((select x->'imagenes' from jsonb_array_elements(s->'products') x where x->>'sku'='BC1043'))<>4 then raise exception 'snapshot images';end if;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
do $test$ begin
 begin perform public.rt_catalog_publication_snapshot();raise exception 'nonmember snapshot';exception when insufficient_privilege then null;end;
end $test$;
rollback;
