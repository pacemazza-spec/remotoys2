begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"aal":"aal1"}',true);
do $$ begin
 begin insert into public.rt_categories(name) values('Prueba MFA');
 raise exception 'aal1 insert allowed';exception when insufficient_privilege then null;end;
 update public.rt_categories set name='No permitido' where id=1; if found then raise exception 'aal1 update allowed'; end if;
 delete from public.rt_categories where id=1; if found then raise exception 'aal1 delete allowed'; end if;
end $$;
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
do $$ declare cid bigint; old_version timestamptz; begin
 insert into public.rt_categories(name) values('Accesorios RC') returning id,updated_at into cid,old_version;
 begin insert into public.rt_categories(name) values('Accésorios-RC');raise exception 'slug collision accepted';exception when unique_violation then null;end;
 update public.rt_categories set name='Repuestos RC' where id=cid;
 if not exists(select 1 from public.rt_categories where id=cid and name='Repuestos RC' and updated_at>old_version) then raise exception 'rename/version failed';end if;
 begin delete from public.rt_categories where id=1;raise exception 'referenced category deleted';exception when foreign_key_violation then null;end;
 delete from public.rt_categories where id=cid;
 if exists(select 1 from public.rt_categories where id=cid) then raise exception 'category not deleted';end if;
 if (select count(*) from public.rt_audit_log where entity='rt_categories' and entity_id=cid::text)<>3 then raise exception 'audit missing';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
do $$ begin
 begin insert into public.rt_categories(name) values('No autorizado');raise exception 'nonmember allowed';exception when insufficient_privilege then null;end;
 update public.rt_categories set name='No autorizado' where id=1;if found then raise exception 'nonmember update allowed';end if;
 delete from public.rt_categories where id=1;if found then raise exception 'nonmember delete allowed';end if;
end $$;
rollback;
