begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
do $$declare x jsonb;begin
 x:=public.rt_finance_simulate('BC1043','web');if x->>'state'<>'incomplete' or x->>'contribution_clp' is not null then raise exception 'missing cost must remain unknown';end if;
 insert into public.rt_finance_sku_costs(sku,cost_clp,vat_basis,source,state) values('BC1043',25000,'economic_net','fixture','documented');
 update public.rt_finance_channel_rules set commission_pct=10,commission_base='gross',fixed_fee_clp=1050,payment_fee_pct=0,source='fixture',target_margin_pct=30 where channel='marketplace';
 insert into public.rt_finance_channel_prices(sku,channel,gross_price_clp,shipping_cost_clp,packaging_clp,other_variable_clp,shipping_charged_gross_clp) values('BC1043','marketplace',59500,4000,500,0,0);
 x:=public.rt_finance_simulate('BC1043','marketplace');
 if x->>'state'<>'estimated' or (x->>'net_revenue_clp')::numeric<>50000 or (x->>'commission_clp')::numeric<>7000 or (x->>'contribution_clp')::numeric<>13500 or (x->>'margin_pct')::numeric<>27 then raise exception 'finance calculation mismatch';end if;
 update public.rt_finance_channel_prices set shipping_cost_clp=null where sku='BC1043' and channel='marketplace';
 x:=public.rt_finance_simulate('BC1043','marketplace');if x->>'state'<>'incomplete' then raise exception 'missing shipping not detected';end if;
end $$;
select set_config('request.jwt.claims','{"aal":"aal1"}',true);
do $$begin
 if exists(select 1 from public.rt_finance_sku_costs) then raise exception 'AAL1 read allowed';end if;
 begin perform public.rt_finance_simulate('BC1043','marketplace');raise exception 'AAL1 simulate allowed';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000099',true);
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
do $$begin
 if exists(select 1 from public.rt_finance_channel_rules) then raise exception 'nonmember read allowed';end if;
 begin perform public.rt_finance_simulate('BC1043','marketplace');raise exception 'nonmember simulate allowed';exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role anon;
do $$begin
 begin perform 1 from public.rt_finance_sku_costs;raise exception 'anon read allowed';exception when insufficient_privilege then null;end;
 begin perform public.rt_finance_simulate('BC1043','marketplace');raise exception 'anon simulate allowed';exception when insufficient_privilege then null;end;
end $$;
rollback;
