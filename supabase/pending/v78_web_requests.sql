-- Web intents are not confirmed orders. No contact details, payments or stock reservations.
create table rt_private.web_intake_config(id boolean primary key default true check(id),enabled boolean not null default false);
insert into rt_private.web_intake_config(id) values(true);
create table rt_private.web_requests(
 id uuid primary key,items jsonb not null,region text not null,commune text not null,mode text not null check(mode in ('delivery','pickup')),
 coupon text not null,quote jsonb not null,created_at timestamptz not null default clock_timestamp(),
 order_id uuid unique references public.rt_orders(id),discarded boolean not null default false
);
alter table rt_private.web_intake_config enable row level security;
alter table rt_private.web_requests enable row level security;
revoke all on rt_private.web_intake_config,rt_private.web_requests from public,anon,authenticated;
create index rt_web_requests_created_idx on rt_private.web_requests(created_at);
create function rt_private.set_web_intake(p_enabled boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 perform rt_private.require_team_owner();
 update rt_private.web_intake_config set enabled=p_enabled where id;
 insert into public.rt_audit_log(actor,action,entity,entity_id,after_data) values(auth.uid(),'update','rt_web_intake','config',jsonb_build_object('enabled',p_enabled));
end $$;
create function rt_private.submit_web_request(p_id uuid,p_items jsonb,p_code text,p_region text,p_commune text,p_mode text,p_expected jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare q jsonb; cleaned jsonb; r text; c text; code text; old rt_private.web_requests%rowtype;
begin
 if not exists(select 1 from rt_private.web_intake_config where id and enabled) then return null;end if;
 if p_id is null or p_items is null or jsonb_typeof(p_items)<>'array' or octet_length(p_items::text)>12000 or jsonb_array_length(p_items) not between 1 and 20 then raise exception 'invalid request';end if;
 if p_mode is null or p_mode not in ('delivery','pickup') or length(coalesce(p_region,''))>80 or length(coalesce(p_commune,''))>80 or length(coalesce(p_code,''))>32 then raise exception 'invalid destination';end if;
 r:=rt_private.destination_key(p_region); c:=rt_private.destination_key(p_commune);code:=upper(btrim(coalesce(p_code,'')));
 if r not in ('arica y parinacota','tarapaca','antofagasta','atacama','coquimbo','valparaiso','metropolitana','o''higgins','maule','nuble','biobio','la araucania','los rios','los lagos','aysen','magallanes') or c !~ '^[a-z][a-z ''-]{0,79}$' or (code<>'' and code !~ '^[A-Z0-9][A-Z0-9_-]{2,31}$') then raise exception 'invalid destination';end if;
 if exists(select 1 from jsonb_array_elements(p_items) x where jsonb_typeof(x)<>'object' or coalesce(x->>'sku','') !~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$' or coalesce(x->>'quantity','') !~ '^[1-9][0-9]?$') then raise exception 'invalid items';end if;
 select jsonb_agg(jsonb_build_object('sku',x->>'sku','quantity',(x->>'quantity')::int) order by x->>'sku') into cleaned from jsonb_array_elements(p_items) x;
 if (select count(distinct x->>'sku') from jsonb_array_elements(cleaned) x)<>jsonb_array_length(cleaned) then raise exception 'duplicate items';end if;
 -- Lock serializes cap and idempotency; owner can disable capture. No PII or IP retention.
 perform pg_catalog.pg_advisory_xact_lock(784019);
 if not exists(select 1 from rt_private.web_intake_config where id and enabled) then return null;end if;
 select * into old from rt_private.web_requests where id=p_id;
 if found then
  if old.items=cleaned and old.region=r and old.commune=c and old.mode=p_mode and old.coupon=code and old.created_at>now()-interval '7 days' and not old.discarded and old.order_id is null and old.quote @> p_expected then return old.id;end if;
  return null;
 end if;
 if (select count(*) from rt_private.web_requests where created_at>=now()-interval '1 day')>=100 then return null;end if;
 delete from rt_private.web_requests where created_at<now()-interval '30 days';
 if (select count(*) from rt_private.web_requests)>=3000 then return null;end if;
 q:=rt_private.weight_quote(cleaned,code,r,c,p_mode);
 if q->>'discount_status'='invalid' or p_expected is null or jsonb_typeof(p_expected)<>'object' or p_expected<>jsonb_build_object('subtotal',q->'subtotal','discount',q->'discount','shipping',q->'shipping','total',q->'total','code',q->'code','billable_kg',q->'billable_kg') then return null;end if;
 insert into rt_private.web_requests(id,items,region,commune,mode,coupon,quote) values(p_id,cleaned,r,c,p_mode,code,q);
 return p_id;
end $$;
create function rt_private.web_request_inbox() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform rt_private.require_content_admin();
 return jsonb_build_object('enabled',(select enabled from rt_private.web_intake_config where id),'requests',coalesce((select jsonb_agg(to_jsonb(w) order by created_at desc) from (select id,items,region,commune,mode,coupon,quote,created_at,order_id,discarded from rt_private.web_requests where created_at>now()-interval '7 days' order by created_at desc limit 100) w),'[]'::jsonb),'received_7d',(select count(*) from rt_private.web_requests where created_at>now()-interval '7 days'),'converted_7d',(select count(*) from rt_private.web_requests where created_at>now()-interval '7 days' and order_id is not null));
end $$;
create function rt_private.convert_web_request(p_id uuid,p_customer_id uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare w rt_private.web_requests%rowtype; q jsonb; oid uuid; amount bigint;
begin
 perform rt_private.require_content_admin();
 select * into strict w from rt_private.web_requests where id=p_id for update;
 if w.order_id is not null then return w.order_id;end if;
 if w.discarded or w.created_at<=now()-interval '7 days' then raise exception 'request expired';end if;
 q:=rt_private.weight_quote(w.items,w.coupon,w.region,w.commune,w.mode);
 if q is distinct from w.quote then raise exception 'quote changed; review manually';end if;
 if w.coupon<>'' then oid:=rt_private.create_discounted_order(p_customer_id,w.items,'whatsapp',w.region,w.commune,(q->>'shipping')::int,w.coupon);
 else oid:=rt_private.create_manual_order(p_customer_id,w.items,'whatsapp',w.region,w.commune,(q->>'shipping')::int);end if;
 select coalesce(sum(quantity::bigint*unit_price_clp),0) into amount from public.rt_order_items where order_id=oid;
 if amount<>(q->>'subtotal')::bigint or not exists(select 1 from public.rt_orders where id=oid and discount_clp=(q->>'discount')::bigint) then raise exception 'quote changed; review manually';end if;
 update rt_private.web_requests set order_id=oid where id=p_id;
 return oid;
end $$;
create function rt_private.discard_web_request(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 perform rt_private.require_content_admin();
 update rt_private.web_requests set discarded=true where id=p_id and order_id is null;
 if not found then raise exception 'request unavailable';end if;
end $$;
revoke all on function rt_private.set_web_intake(boolean),rt_private.submit_web_request(uuid,jsonb,text,text,text,text,jsonb),rt_private.web_request_inbox(),rt_private.convert_web_request(uuid,uuid),rt_private.discard_web_request(uuid) from public,anon,authenticated;
grant execute on function rt_private.set_web_intake(boolean),rt_private.web_request_inbox(),rt_private.convert_web_request(uuid,uuid),rt_private.discard_web_request(uuid) to authenticated;
grant execute on function rt_private.submit_web_request(uuid,jsonb,text,text,text,text,jsonb) to anon,authenticated;
create function public.rt_set_web_intake(p_enabled boolean) returns void language sql security invoker set search_path='' as $$select rt_private.set_web_intake(p_enabled)$$;
create function public.rt_submit_web_request(p_id uuid,p_items jsonb,p_code text,p_region text,p_commune text,p_mode text,p_expected jsonb) returns uuid language sql security invoker set search_path='' as $$select rt_private.submit_web_request(p_id,p_items,p_code,p_region,p_commune,p_mode,p_expected)$$;
create function public.rt_web_request_inbox() returns jsonb language sql stable security invoker set search_path='' as $$select rt_private.web_request_inbox()$$;
create function public.rt_convert_web_request(p_id uuid,p_customer_id uuid) returns uuid language sql security invoker set search_path='' as $$select rt_private.convert_web_request(p_id,p_customer_id)$$;
create function public.rt_discard_web_request(p_id uuid) returns void language sql security invoker set search_path='' as $$select rt_private.discard_web_request(p_id)$$;
revoke all on function public.rt_set_web_intake(boolean),public.rt_submit_web_request(uuid,jsonb,text,text,text,text,jsonb),public.rt_web_request_inbox(),public.rt_convert_web_request(uuid,uuid),public.rt_discard_web_request(uuid) from public,anon,authenticated;
grant execute on function public.rt_set_web_intake(boolean),public.rt_web_request_inbox(),public.rt_convert_web_request(uuid,uuid),public.rt_discard_web_request(uuid) to authenticated;
grant execute on function public.rt_submit_web_request(uuid,jsonb,text,text,text,text,jsonb) to anon,authenticated;
