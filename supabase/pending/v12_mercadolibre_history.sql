-- Candidate only. Reconcile schema and test before applying to hosted database.
begin;
create table public.rt_ml_accounts (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 seller_id text check (seller_id ~ '^[0-9]{1,20}$'),
 token_cipher text, expires_at timestamptz,
 lease_id uuid, lease_until timestamptz,
 job jsonb, updated_at timestamptz not null default now(),
 check ((seller_id is null and token_cipher is null and expires_at is null) or
 (seller_id is not null and token_cipher is not null and expires_at is not null))
);
create table public.rt_ml_oauth_states (
 state_hash text primary key check (state_hash ~ '^[a-f0-9]{64}$'),
 owner_id uuid not null references auth.users(id) on delete cascade,
 verifier_cipher text not null, expires_at timestamptz not null
);
create index rt_ml_states_expiry on public.rt_ml_oauth_states(expires_at);
create table public.rt_ml_orders (
 owner_id uuid not null references auth.users(id) on delete cascade,
 seller_id text not null check (seller_id ~ '^[0-9]{1,20}$'),
 order_id text not null check (order_id ~ '^[0-9]{1,20}$'),
 created_at timestamptz not null, source_updated_at timestamptz,
 status text not null, currency_id text not null check(currency_id ~ '^[A-Z]{3}$'),
 total_amount numeric(18,4) not null check(total_amount>=0),
 paid_amount numeric(18,4), lines jsonb not null check(jsonb_typeof(lines)='array'),
 imported_at timestamptz not null default now(),
 primary key(owner_id,seller_id,order_id)
);
create index rt_ml_orders_history on public.rt_ml_orders(owner_id,seller_id,created_at desc);
alter table public.rt_ml_accounts enable row level security;
alter table public.rt_ml_oauth_states enable row level security;
alter table public.rt_ml_orders enable row level security;
revoke all on public.rt_ml_accounts,public.rt_ml_oauth_states,public.rt_ml_orders from public,anon,authenticated;
grant select,insert,update,delete on public.rt_ml_accounts,public.rt_ml_oauth_states,public.rt_ml_orders to service_role;
commit;
