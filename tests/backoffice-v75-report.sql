begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
select public.rt_save_discount('REPORTFIX','percent',10,0,null,null,'QA',true);
do $$declare cid uuid; oid uuid; r jsonb;begin
 insert into public.rt_customers(name) values('Fixture reporting') returning id into cid;
 oid:=public.rt_create_discounted_order(cid,'[{"sku":"BC1043","quantity":1}]','whatsapp',null,null,0,'REPORTFIX');
 select x into r from jsonb_array_elements(public.rt_campaign_report()) x where x->>'code'='REPORTFIX';
 if r->>'pending'<>'1' or r->>'fulfilled'<>'0' or r->>'fulfilled_net_products_clp'<>'0' or r::text like '%Fixture reporting%' then raise exception 'campaign report mismatch';end if;
end $$;
select set_config('request.jwt.claims','{"aal":"aal1"}',true);
do $$begin begin perform public.rt_campaign_report();raise exception 'AAL1 report allowed';exception when insufficient_privilege then null;end;end $$;
reset role;
set local role anon;
do $$begin begin perform public.rt_campaign_report();raise exception 'anon report allowed';exception when insufficient_privilege then null;end;end $$;
rollback;
