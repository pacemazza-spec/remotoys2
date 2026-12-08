-- V8.0 candidate: additive, no production application or real values.
-- CLP integer amounts; acquisition is normalized economic cost (excludes recoverable VAT).
-- The old rt_products.cost_clp is deliberately not copied or reinterpreted.
create table public.rt_finance_sku_costs(
 sku text primary key references public.rt_products(sku),
 cost_clp integer not null check(cost_clp>=0),
 vat_basis text not null check(vat_basis in ('economic_net','nonrecoverable_included')),
 source text not null check(length(btrim(source)) between 1 and 120),
 state text not null check(state in ('estimated','documented')),
 updated_at timestamptz not null default clock_timestamp()
);
create table public.rt_finance_channel_rules(
 channel text primary key check(channel in ('marketplace','b2b','b2c','web')),
 commission_pct numeric(7,4) check(commission_pct between 0 and 100),
 commission_base text not null default 'gross' check(commission_base in ('gross','net')),
 fixed_fee_clp integer check(fixed_fee_clp>=0),
 payment_fee_pct numeric(7,4) check(payment_fee_pct between 0 and 100),
 target_margin_pct numeric(7,4) check(target_margin_pct>=0 and target_margin_pct<100),
 source text check(length(btrim(source)) between 1 and 120),
 updated_at timestamptz not null default clock_timestamp()
);
-- Seed channel labels only. Null means unconfigured, never a zero commission.
insert into public.rt_finance_channel_rules(channel) values ('marketplace'),('b2b'),('b2c'),('web');
create table public.rt_finance_channel_prices(
 sku text not null references public.rt_finance_sku_costs(sku),
 channel text not null references public.rt_finance_channel_rules(channel),
 gross_price_clp integer check(gross_price_clp>0),
 shipping_cost_clp integer check(shipping_cost_clp>=0),
 packaging_clp integer check(packaging_clp>=0),
 other_variable_clp integer check(other_variable_clp>=0),
 shipping_charged_gross_clp integer check(shipping_charged_gross_clp>=0),
 updated_at timestamptz not null default clock_timestamp(),
 primary key(sku,channel),
 check ((channel in ('web','b2b') and gross_price_clp is null) or (channel in ('marketplace','b2c') and gross_price_clp is not null))
);
-- All three tables are administration-only, no anonymous access, no direct deletes.
do $$
declare t text;
begin
 foreach t in array array['rt_finance_sku_costs','rt_finance_channel_rules','rt_finance_channel_prices'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public, anon, authenticated',t);
  execute format('grant select,insert,update on public.%I to authenticated',t);
  execute format('create policy finance_read on public.%I for select to authenticated using ((select auth.uid()) is not null and (select auth.jwt()->>''aal'')=''aal2'' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role in (''owner'',''admin'')))',t);
  execute format('create policy finance_insert on public.%I for insert to authenticated with check ((select auth.uid()) is not null and (select auth.jwt()->>''aal'')=''aal2'' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role in (''owner'',''admin'')))',t);
  execute format('create policy finance_update on public.%I for update to authenticated using ((select auth.uid()) is not null and (select auth.jwt()->>''aal'')=''aal2'' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role in (''owner'',''admin''))) with check ((select auth.uid()) is not null and (select auth.jwt()->>''aal'')=''aal2'' and exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and m.role in (''owner'',''admin'')))',t);
 end loop;
end $$;
-- Server-owned timestamp. No new SECURITY DEFINER.
create function rt_private.finance_touch() returns trigger language plpgsql security invoker set search_path='' as $$
begin new.updated_at=clock_timestamp(); return new;end $$;
revoke all on function rt_private.finance_touch() from public,anon,authenticated;
create trigger finance_sku_touch before insert or update on public.rt_finance_sku_costs for each row execute function rt_private.finance_touch();
create trigger finance_rules_touch before insert or update on public.rt_finance_channel_rules for each row execute function rt_private.finance_touch();
create trigger finance_prices_touch before insert or update on public.rt_finance_channel_prices for each row execute function rt_private.finance_touch();
-- Unit simulation only. Cost fields and percentage fees are ECONOMIC amounts, already excluding recoverable input VAT.
-- Payment fee is on gross merchandise price; no fee charged on shipping in initial scope.
-- Shipping cost and fixed charge here assume one SKU/one-unit order. No historical order margin inferred.
-- Live sale price for linked channels. Only authorized staff may use this helper.
create function rt_private.finance_linked_price(p_sku text,p_channel text) returns integer
language plpgsql stable security definer set search_path='' as $$
begin
 perform rt_private.require_commerce_owner();
 if p_channel='web' then return (select p.price_clp from public.rt_products p join public.rt_categories c on c.id=p.category_id where p.sku=p_sku and p.active and c.active and not exists(select 1 from public.rt_retired_skus r where upper(r.sku)=upper(p.sku)));end if;
 if p_channel='b2b' then return (select p.gross_clp from rt_private.b2b_visible_products() p where p.sku=p_sku);end if;
 return null;
end $$;
revoke all on function rt_private.finance_linked_price(text,text) from public,anon,authenticated;
grant execute on function rt_private.finance_linked_price(text,text) to authenticated;
create function public.rt_finance_linked_price(p_sku text,p_channel text) returns integer language sql stable security invoker set search_path='' as $$select rt_private.finance_linked_price(p_sku,p_channel)$$;
revoke all on function public.rt_finance_linked_price(text,text) from public,anon,authenticated;
grant execute on function public.rt_finance_linked_price(text,text) to authenticated;
-- Private append-only audit, inaccessible directly to client roles.
create table rt_private.finance_changes(
 id bigint generated always as identity primary key, actor uuid, entity text not null, action text not null,
 before_data jsonb, after_data jsonb, created_at timestamptz not null default clock_timestamp()
);
alter table rt_private.finance_changes enable row level security;
revoke all on rt_private.finance_changes from public,anon,authenticated;
create function rt_private.finance_audit() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_schema<>'public' or tg_table_name not in ('rt_finance_sku_costs','rt_finance_channel_rules','rt_finance_channel_prices') then raise exception 'invalid finance audit target';end if;
 perform rt_private.require_commerce_owner();
 insert into rt_private.finance_changes(actor,entity,action,before_data,after_data) values(auth.uid(),tg_table_name,lower(tg_op),case when tg_op='UPDATE' then to_jsonb(old) else null end,to_jsonb(new));
 return new;
end $$;
revoke all on function rt_private.finance_audit() from public,anon,authenticated;
create trigger finance_cost_audit after insert or update on public.rt_finance_sku_costs for each row execute function rt_private.finance_audit();
create trigger finance_rules_audit after insert or update on public.rt_finance_channel_rules for each row execute function rt_private.finance_audit();
create trigger finance_prices_audit after insert or update on public.rt_finance_channel_prices for each row execute function rt_private.finance_audit();

create function public.rt_finance_simulate(p_sku text,p_channel text)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare c public.rt_finance_sku_costs%rowtype; r public.rt_finance_channel_rules%rowtype; p public.rt_finance_channel_prices%rowtype;
 net numeric; commission numeric; payment numeric; contribution numeric; sale_price integer;
begin
 perform rt_private.require_commerce_owner();
 select * into c from public.rt_finance_sku_costs where sku=p_sku;
 select * into r from public.rt_finance_channel_rules where channel=p_channel;
 select * into p from public.rt_finance_channel_prices where sku=p_sku and channel=p_channel;
 sale_price:=case when p_channel in ('web','b2b') then rt_private.finance_linked_price(p_sku,p_channel) else p.gross_price_clp end;
 if sale_price is null or c.sku is null or r.channel is null or p.sku is null or r.commission_pct is null or r.fixed_fee_clp is null or r.payment_fee_pct is null or r.source is null or p.shipping_cost_clp is null or p.packaging_clp is null or p.other_variable_clp is null or p.shipping_charged_gross_clp is null then
  return jsonb_build_object('state','incomplete','contribution_clp',null,'margin_pct',null);
 end if;
 net:=round((sale_price::numeric+p.shipping_charged_gross_clp)/1.19);
 commission:=round((case when r.commission_base='gross' then sale_price::numeric else sale_price::numeric/1.19 end)*r.commission_pct/100)+r.fixed_fee_clp;
 payment:=round(sale_price::numeric*r.payment_fee_pct/100);
 contribution:=net-c.cost_clp-commission-payment-p.shipping_cost_clp-p.packaging_clp-p.other_variable_clp;
 return jsonb_build_object('state','estimated','gross_price_clp',sale_price,'net_revenue_clp',net,'cost_clp',c.cost_clp,'commission_clp',commission,'payment_clp',payment,'contribution_clp',contribution,'margin_pct',round(contribution*100/nullif(net,0),2));
end $$;
revoke all on function public.rt_finance_simulate(text,text) from public,anon,authenticated;
grant execute on function public.rt_finance_simulate(text,text) to authenticated;
