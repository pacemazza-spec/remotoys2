begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
insert into storage.objects(bucket_id,name) values('rt-category-banners','CB-11111111-1111-4111-8111-111111111111.webp');
select public.rt_save_home_content(1,'{"title":"Banner fixture","hero_banner":"CB-11111111-1111-4111-8111-111111111111.webp","hero_banner_alt":"Foto fixture"}',false);
reset role;
set local role anon;
do $$begin
 if exists(select 1 from storage.objects where bucket_id='rt-category-banners') then raise exception 'private banner exposed';end if;
 begin perform public.rt_media_library();raise exception 'library exposed';exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role authenticated;
select public.rt_save_home_content(2,'{"title":"Banner fixture","hero_banner":"CB-11111111-1111-4111-8111-111111111111.webp","hero_banner_alt":"Foto fixture"}',true);
select public.rt_save_home_content(3,'{"title":"Second fixture"}',true);
do $$begin
 if jsonb_array_length(public.rt_home_history())<>3 then raise exception 'history missing';end if;
 perform public.rt_restore_home(4,3);
 if public.rt_storefront_home()->>'title'<>'Second fixture' or public.rt_home_editor()->'draft'->>'title'<>'Banner fixture' then raise exception 'restore overwrote public or missing draft';end if;
 begin perform public.rt_restore_home(4,3);raise exception 'stale restore';exception when raise_exception then if sqlerrm<>'stale homepage' then raise;end if;end;
end $$;
select public.rt_save_home_content(5,'{"title":"Banner fixture","hero_banner":"CB-11111111-1111-4111-8111-111111111111.webp","hero_banner_alt":"Foto fixture"}',true);
reset role;
set local role anon;
do $$begin if (select count(*) from storage.objects where bucket_id='rt-category-banners')<>1 then raise exception 'published banner missing';end if;end $$;
rollback;
