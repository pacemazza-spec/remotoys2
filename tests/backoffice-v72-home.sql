begin;
insert into auth.users(id,email,email_confirmed_at) values('10000000-0000-0000-0000-000000000072','home-fixture@example.invalid',now());
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
select public.rt_team_grant_admin('home-fixture@example.invalid');
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000072',true);
select set_config('request.jwt.claims','{"aal":"aal1"}',true);
do $$begin
 begin perform public.rt_home_editor();raise exception 'aal1 read';exception when insufficient_privilege then null;end;
 begin perform public.rt_save_home_content(1,'{}',true);raise exception 'aal1 publish';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
do $$declare v jsonb;begin
 v:=public.rt_save_home_content(1,'{"title":"Borrador fixture","hero_sku":"BC1043","hero_photo":0,"featured_skus":["BC1043"],"sections":["featured","categories"]}',false);
 if v->>'version'<>'2' or v->'published'<>'{}'::jsonb then raise exception 'draft state mismatch';end if;
 begin perform public.rt_save_home_content(1,'{}',true);raise exception 'stale accepted';exception when raise_exception then if sqlerrm<>'stale homepage' then raise;end if;end;
 begin perform public.rt_save_home_content(2,'{"raw_html":"<script>bad</script>"}',true);raise exception 'raw field accepted';exception when raise_exception then if sqlerrm<>'invalid homepage' then raise;end if;end;
 begin perform public.rt_save_home_content(2,'{"hero_sku":"DOES-NOT-EXIST"}',true);raise exception 'invalid product accepted';exception when raise_exception then if sqlerrm<>'unknown or inactive product' then raise;end if;end;
end $$;
reset role;
set local role anon;
do $$begin
 if public.rt_storefront_home()<>'{}'::jsonb then raise exception 'draft exposed';end if;
 begin perform public.rt_home_editor();raise exception 'anonymous editor';exception when insufficient_privilege then null;end;
 begin perform public.rt_save_home_content(2,'{}',true);raise exception 'anonymous publish';exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role authenticated;
select public.rt_save_home_content(2,'{"title":"Portada publicada fixture","sections":["featured","categories"]}',true);
reset role;
set local role anon;
do $$begin
 if public.rt_storefront_home()->>'title'<>'Portada publicada fixture' then raise exception 'publication missing';end if;
end $$;
rollback;
