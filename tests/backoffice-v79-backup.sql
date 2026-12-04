begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
do $$declare b jsonb;begin
 b:=public.rt_operational_backup();
 if b->>'format'<>'remotoys-operational-v1' or jsonb_array_length(b->'tables'->'products')<>34 or b->'tables' ? 'auth' or b->'tables' ? 'admin_members' then raise exception 'backup scope mismatch';end if;
 perform public.rt_purge_expired_requests();
end $$;
select set_config('request.jwt.claims','{"aal":"aal1"}',true);
do $$begin begin perform public.rt_operational_backup();raise exception 'aal1 backup';exception when insufficient_privilege then null;end;end $$;
reset role;
set local role anon;
do $$begin begin perform public.rt_operational_backup();raise exception 'anonymous backup';exception when insufficient_privilege then null;end;end $$;
reset role;
update public.rt_admin_members set role='admin' where role='owner';
set local role authenticated;
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
do $$begin
 begin perform public.rt_operational_backup();raise exception 'admin backup';exception when insufficient_privilege then null;end;
 begin perform public.rt_purge_expired_requests();raise exception 'admin purge';exception when insufficient_privilege then null;end;
end $$;
rollback;
