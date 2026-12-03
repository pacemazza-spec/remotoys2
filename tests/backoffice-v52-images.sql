begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"aal":"aal1"}',true);
do $test$ begin
 begin perform public.rt_replace_product_images('BC1043',array[]::text[],array[]::text[]);raise exception 'aal1 gallery write';exception when insufficient_privilege then null;end;
 begin insert into storage.objects(bucket_id,name) values('rt-catalog-drafts','UP-11111111-1111-4111-8111-111111111111.webp');raise exception 'aal1 upload';exception when insufficient_privilege then null;end;
end $test$;
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
do $test$ declare original text[]; next_paths text[]; uploaded text:='assets/productos/UP-11111111-1111-4111-8111-111111111111.webp';begin
 insert into storage.objects(bucket_id,name) values('rt-catalog-drafts','UP-11111111-1111-4111-8111-111111111111.webp');
 select array_agg(path order by position) into original from public.rt_product_images where sku='BC1043';
 next_paths=array_prepend(uploaded,original);
 perform public.rt_replace_product_images('BC1043',original,next_paths);
 if (select path from public.rt_product_images where sku='BC1043' and position=1)<>uploaded then raise exception 'primary failed';end if;
 begin perform public.rt_replace_product_images('BC1043',original,original);raise exception 'stale accepted';exception when raise_exception then if sqlerrm<>'stale gallery' then raise;end if;end;
 begin perform public.rt_replace_product_images('BC1043',next_paths,array[uploaded,uploaded]);raise exception 'duplicate accepted';exception when raise_exception then if sqlerrm<>'invalid gallery' then raise;end if;end;
 perform public.rt_replace_product_images('BC1043',next_paths,original);
 if (select count(*) from public.rt_audit_log where entity='rt_product_images' and entity_id='BC1043')=0 then raise exception 'missing image audit';end if;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
do $test$ begin
 if exists(select 1 from storage.objects where bucket_id='rt-catalog-drafts') then raise exception 'nonmember read';end if;
 begin perform public.rt_replace_product_images('BC1043',array[]::text[],array[]::text[]);raise exception 'nonmember write';exception when insufficient_privilege then null;end;
end $test$;
rollback;
