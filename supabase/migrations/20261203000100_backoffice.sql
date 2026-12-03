-- Remotoys V5.0: isolated commerce model, read-only API until V5.1.
begin;
create table public.rt_admin_members (
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null check(role in ('owner','admin','viewer')),
 created_at timestamptz not null default now()
);
create table public.rt_categories (
 id bigint generated always as identity primary key,
 name text not null unique check(length(trim(name))>0)
);
create table public.rt_retired_skus (sku text primary key, retired_at timestamptz not null default now());
create table public.rt_products (
 sku text primary key check(length(trim(sku))>0),
 category_id bigint not null references public.rt_categories(id),
 name text not null check(length(trim(name))>0),
 description text not null,
 highlight text not null default '',
 price_clp integer not null check(price_clp>0),
 currency text not null default 'CLP' check(currency='CLP'),
 active boolean not null default true,
 features jsonb not null default '[]' check(jsonb_typeof(features)='array'),
 included jsonb not null default '[]' check(jsonb_typeof(included)='array'),
 source_data jsonb not null default '{}' check(jsonb_typeof(source_data)='object'),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table public.rt_product_images (
 sku text not null references public.rt_products(sku) on delete restrict,
 position integer not null check(position>=1),
 path text not null check(path ~ '^assets/productos/[A-Za-z0-9._-]+\.webp$'),
 primary key(sku,position),unique(sku,path)
);
-- Unknown inventory is represented by an absent row; zero is a confirmed zero.
create table public.rt_inventory (
 sku text primary key references public.rt_products(sku),
 on_hand integer not null check(on_hand>=0),reserved integer not null default 0 check(reserved>=0),
 updated_at timestamptz not null default now(),check(reserved<=on_hand)
);
create table public.rt_inventory_movements (
 id bigint generated always as identity primary key,
 sku text not null references public.rt_products(sku),
 quantity_delta integer not null check(quantity_delta<>0),
 reason text not null check(length(trim(reason))>0),
 actor uuid references auth.users(id),created_at timestamptz not null default now()
);
create table public.rt_customers (
 id uuid primary key default gen_random_uuid(),
 name text not null, email text,phone text,
 created_at timestamptz not null default now()
);
create table public.rt_orders (
 id uuid primary key default gen_random_uuid(),
 customer_id uuid not null references public.rt_customers(id),
 status text not null default 'draft' check(status in ('draft','pending_confirmation','confirmed','cancelled','fulfilled')),
 currency text not null default 'CLP' check(currency='CLP'),
 channel text not null check(channel in ('whatsapp','web','manual')),
 delivery_region text,delivery_commune text,
 shipping_clp integer check(shipping_clp>=0),
 created_at timestamptz not null default now()
);
create table public.rt_order_items (
 order_id uuid not null references public.rt_orders(id) on delete restrict,
 sku text not null references public.rt_products(sku),
 name_snapshot text not null,unit_price_clp integer not null check(unit_price_clp>0),
 quantity integer not null check(quantity>0 and quantity<=99),
 primary key(order_id,sku)
);
create table public.rt_payments (
 id uuid primary key default gen_random_uuid(),order_id uuid not null references public.rt_orders(id),
 provider text not null,provider_reference text not null,
 status text not null check(status in ('pending','approved','rejected','refunded','cancelled')),
 amount_clp integer not null check(amount_clp>0),
 created_at timestamptz not null default now(),unique(provider,provider_reference)
);
create table public.rt_audit_log (
 id bigint generated always as identity primary key,actor uuid references auth.users(id),
 action text not null, entity text not null,entity_id text not null,
 created_at timestamptz not null default now()
);
create index rt_products_category_idx on public.rt_products(category_id);
create index rt_orders_customer_idx on public.rt_orders(customer_id);
create index rt_order_items_sku_idx on public.rt_order_items(sku);
create index rt_movements_sku_idx on public.rt_inventory_movements(sku);
create index rt_payments_order_idx on public.rt_payments(order_id);
-- Prevent accidental resurrection of retired SKUs through seed or later privileged edits.
create function public.rt_block_retired() returns trigger language plpgsql set search_path='' as $$
begin
 if new.active and exists(select 1 from public.rt_retired_skus where sku=new.sku) then
  raise exception 'Retired SKU cannot be activated';
 end if;
 return new;
end $$;
revoke all on function public.rt_block_retired() from public,anon,authenticated;
create trigger rt_products_block_retired before insert or update on public.rt_products
 for each row execute function public.rt_block_retired();
-- No broad public grants. RLS on every table, explicit per-role read-only access.
do $$
declare t text;
begin
 foreach t in array array['rt_admin_members','rt_categories','rt_retired_skus','rt_products','rt_product_images','rt_inventory','rt_inventory_movements','rt_customers','rt_orders','rt_order_items','rt_payments','rt_audit_log'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on table public.%I from public,anon,authenticated',t);
 end loop;
end $$;
grant select on public.rt_admin_members to authenticated;
create policy rt_self_membership on public.rt_admin_members for select to authenticated using (user_id=(select auth.uid()));
-- This phase exposes only catalog and inventory reads to explicitly enrolled staff.
do $$
declare t text;
begin
 foreach t in array array['rt_categories','rt_products','rt_product_images','rt_inventory','rt_retired_skus'] loop
  execute format('grant select on table public.%I to authenticated',t);
  execute format('create policy rt_staff_read on public.%I for select to authenticated using (exists (select 1 from public.rt_admin_members m where m.user_id=(select auth.uid())))',t);
 end loop;
end $$;
-- Customer/order/payment data deliberately has no API grants or policies in V5.0.
-- No anon storefront API, no writes, no signup, no payment or order simulation.
commit;
