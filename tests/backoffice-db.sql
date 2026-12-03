-- Executed against disposable PostgreSQL with a minimal Supabase auth-role fixture.
do $$ begin
 if (select count(*) from public.rt_products where active)<>34 then raise exception 'active products';end if;
 if (select count(*) from public.rt_categories)<>7 then raise exception 'categories';end if;
 if (select count(*) from public.rt_product_images)<>160 then raise exception 'images';end if;
 if (select count(*) from public.rt_retired_skus)<>2 then raise exception 'retired';end if;
 if exists(select 1 from public.rt_inventory) then raise exception 'invented stock';end if;
 if exists(select 1 from public.rt_orders) or exists(select 1 from public.rt_customers) or exists(select 1 from public.rt_payments) then raise exception 'invented records';end if;
 if has_table_privilege('anon','public.rt_products','SELECT') then raise exception 'anon read';end if;
 if has_table_privilege('authenticated','public.rt_products','UPDATE') then raise exception 'write granted';end if;
 if has_table_privilege('authenticated','public.rt_customers','SELECT') then raise exception 'private data granted';end if;
end $$;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
insert into public.rt_admin_members(user_id,role) values ('00000000-0000-0000-0000-000000000001','owner');
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
do $$ begin if (select count(*) from public.rt_products)<>0 then raise exception 'unauthorized read';end if;end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
do $$ begin if (select count(*) from public.rt_products)<>34 then raise exception 'authorized read failed';end if;end $$;
reset role;
do $$ begin
 begin
 insert into public.rt_products(sku,category_id,name,description,price_clp) values ('NO.628E',1,'test','test',1);
 raise exception 'retired guard missing';
 exception when raise_exception then if sqlerrm<>'Retired SKU cannot be activated' then raise;end if;
 end;
end $$;
