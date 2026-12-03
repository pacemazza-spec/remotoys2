begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"aal":"aal1"}',true);
do $$ begin
 begin insert into public.rt_products(sku,category_id,name,description,price_clp,active) values('TEST-DRAFT',1,'Test','Test',1,false);
 raise exception 'aal1 insert allowed'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
do $$ begin
 insert into public.rt_products(sku,category_id,name,description,price_clp,active) values('TEST-DRAFT',1,'Test','Test',1,false);
 if not exists(select 1 from public.rt_products where sku='TEST-DRAFT' and not active) then raise exception 'draft missing'; end if;
 if exists(select 1 from public.rt_inventory where sku='TEST-DRAFT') then raise exception 'invented inventory'; end if;
 if not exists(select 1 from public.rt_audit_log where entity_id='TEST-DRAFT' and action='insert' and before_data is null and after_data->>'active'='false') then raise exception 'missing insert audit';end if;
 begin insert into public.rt_products(sku,category_id,name,description,price_clp,active) values('TEST-DRAFT',1,'Duplicate','Test',1,false);
 raise exception 'duplicate accepted'; exception when unique_violation then null; end;
 begin insert into public.rt_products(sku,category_id,name,description,price_clp,active) values('NO.628E',1,'Retired','Test',1,false);
 raise exception 'retired accepted'; exception when insufficient_privilege then null; end;
 begin insert into public.rt_products(sku,category_id,name,description,price_clp,active) values('TEST-ACTIVE',1,'Active','Test',1,true);
 raise exception 'active creation allowed'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
do $$ begin
 begin insert into public.rt_products(sku,category_id,name,description,price_clp,active) values('TEST-NONMEMBER',1,'Test','Test',1,false);
 raise exception 'nonmember insert allowed'; exception when insufficient_privilege then null; end;
end $$;
rollback;
