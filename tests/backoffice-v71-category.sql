begin;
insert into auth.users(id,email,email_confirmed_at) values('10000000-0000-0000-0000-000000000071','category-fixture@example.invalid',now());
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
select public.rt_team_grant_admin('category-fixture@example.invalid');
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000071',true);
select set_config('request.jwt.claims','{"aal":"aal1"}',true);
do $$begin
 begin insert into storage.objects(bucket_id,name) values('rt-category-banners','CB-11111111-1111-4111-8111-111111111111.webp');raise exception 'aal1 allowed';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
insert into storage.objects(bucket_id,name) values('rt-category-banners','CB-11111111-1111-4111-8111-111111111111.webp'),('rt-category-banners','CB-22222222-2222-4222-8222-222222222222.webp');
insert into public.rt_categories(name,display_title,description,sort_order,active,banner_path,banner_alt) values('V71 fixture','Título fixture','Descripción fixture',4,false,'CB-11111111-1111-4111-8111-111111111111.webp','Foto fixture');
do $$begin
 if not exists(select 1 from public.rt_categories where name='V71 fixture') then raise exception 'category creation failed';end if;
 begin update public.rt_categories set banner_path='CB-33333333-3333-4333-8333-333333333333.webp' where name='V71 fixture';raise exception 'missing banner allowed';exception when raise_exception then if sqlerrm<>'unknown category banner' then raise;end if;end;
end $$;
reset role;
set local role anon;
do $$begin
 if public.rt_storefront_categories()::text like '%V71 fixture%' then raise exception 'draft category exposed';end if;
 if exists(select 1 from storage.objects where bucket_id='rt-category-banners') then raise exception 'draft banner exposed';end if;
end $$;
reset role;
set local role authenticated;
update public.rt_categories set active=true where name='V71 fixture';
reset role;
set local role anon;
do $$begin
 if public.rt_storefront_categories()::text not like '%Título fixture%' then raise exception 'active content absent';end if;
 if (select count(*) from storage.objects where bucket_id='rt-category-banners')<>1 then raise exception 'unlinked banner exposed or linked missing';end if;
end $$;
rollback;
