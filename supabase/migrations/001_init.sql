-- My Wallet v3: initial schema (covers v3.0 to v3.2 so later releases need no migration).
-- Every row belongs to one user; RLS limits each user to their own rows.
-- Rows are never hard-deleted: clients set deleted_at so other devices receive the delete.
-- ids are text generated on the client (deterministic for generated rows: r_<ruleId>_<date>, i_<planId>_<k>).
-- No foreign keys between tables on purpose: devices push offline changes in any order,
-- and rows are only soft-deleted, so references are checked on the client.

-- updated_at is always set by the server, so last-write-wins and incremental pull use one clock.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create table public.wallets (
  id              text primary key,
  user_id         uuid not null default auth.uid(),
  name            text not null check (char_length(name) between 1 and 40),
  kind            text not null default 'cash' check (kind in ('cash', 'bank', 'credit')),
  alias           text check (alias ~ '^[a-z0-9_]{1,12}$'),           -- quick entry "@vcb"
  opening_balance bigint not null default 0,
  sort            integer not null default 0,
  archived        boolean not null default false,
  -- credit card
  credit_limit    bigint check (credit_limit >= 0),
  statement_day   smallint check (statement_day between 1 and 31),
  due_day         smallint check (due_day between 1 and 31),
  pay_wallet_id   text,                                               -- wallet that pays this card
  -- bank overdraft
  overdraft_limit bigint check (overdraft_limit >= 0),
  overdraft_rate  numeric(6, 3) check (overdraft_rate >= 0),         -- % per year
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  deleted_at      timestamptz
);

create table public.categories (
  id         text primary key,
  user_id    uuid not null default auth.uid(),
  name       text not null check (char_length(name) between 1 and 40),
  type       text not null check (type in ('in', 'out')),
  color      text check (color ~ '^#[0-9a-fA-F]{6}$'),
  sort       integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.transactions (
  id             text primary key,
  user_id        uuid not null default auth.uid(),
  wallet_id      text not null,
  type           text not null check (type in ('in', 'out', 'transfer', 'adjust')),
  amount         bigint not null,
  category_id    text,
  to_wallet_id   text,
  date           date not null,
  note           text not null default '' check (char_length(note) <= 200),
  recurring_id   text,
  installment_id text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  deleted_at     timestamptz,
  -- adjust stores the signed difference; every other type is a positive amount
  check ((type = 'adjust' and amount <> 0) or (type <> 'adjust' and amount > 0)),
  check ((type = 'transfer') = (to_wallet_id is not null)),
  check (type not in ('transfer', 'adjust') or category_id is null)
);

create table public.recurring (
  id           text primary key,
  user_id      uuid not null default auth.uid(),
  wallet_id    text not null,
  type         text not null check (type in ('in', 'out', 'transfer')),
  amount       bigint not null check (amount > 0),
  category_id  text,
  to_wallet_id text,
  note         text not null default '' check (char_length(note) <= 200),
  freq         text not null check (freq in ('monthly', 'weekly')),
  day          smallint not null,                                     -- monthly: 1..31, weekly: 0 (Sun)..6
  start_date   date not null,
  next_date    date not null,
  mode         text not null default 'auto' check (mode in ('auto', 'remind')),
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  deleted_at   timestamptz,
  check ((freq = 'monthly' and day between 1 and 31) or (freq = 'weekly' and day between 0 and 6)),
  check ((type = 'transfer') = (to_wallet_id is not null))
);

create table public.installments (
  id              text primary key,
  user_id         uuid not null default auth.uid(),
  wallet_id       text not null,                                      -- the credit card
  name            text not null check (char_length(name) between 1 and 80),
  price           bigint not null check (price > 0),
  months          smallint not null check (months between 1 and 60),
  monthly_rate    numeric(6, 3) not null default 0 check (monthly_rate >= 0),  -- % per month
  fee_pct         numeric(6, 3) not null default 0 check (fee_pct >= 0),       -- conversion fee, first period
  start_statement date not null,
  category_id     text,
  expense_mode    text not null default 'per_period' check (expense_mode in ('per_period', 'full_at_purchase')),
  active          boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  deleted_at      timestamptz
);

-- one row per user
create table public.settings (
  user_id    uuid primary key default auth.uid(),
  budgets    jsonb not null default '{}'::jsonb,   -- { category_id: amount }
  templates  jsonb not null default '[]'::jsonb,   -- [{ key, type, category_id, wallet_id, note, amount, pinned }]
  reminders  jsonb not null default '{}'::jsonb,
  prefs      jsonb not null default '{}'::jsonb,   -- lang, theme, accent, hide_amounts...
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- one row per device that allowed notifications
create table public.push_subscriptions (
  id         text primary key,
  user_id    uuid not null default auth.uid(),
  endpoint   text not null,
  p256dh     text not null,
  auth       text not null,
  device     text not null default '' check (char_length(device) <= 80),
  reminders  jsonb not null default '{}'::jsonb,   -- per-device times
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (user_id, endpoint)
);

-- triggers, indexes, RLS: same for every table
do $$
declare
  t text;
begin
  foreach t in array array['wallets', 'categories', 'transactions', 'recurring', 'installments', 'settings', 'push_subscriptions']
  loop
    execute format('create trigger set_updated_at before insert or update on public.%I
                    for each row execute function public.set_updated_at()', t);
    execute format('create index %I on public.%I (user_id, updated_at)', t || '_user_updated_idx', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);  -- no delete/truncate for clients
    execute format('grant select, insert, update on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for select to authenticated
                    using ((select auth.uid()) = user_id)', t || '_select_own', t);
    execute format('create policy %I on public.%I for insert to authenticated
                    with check ((select auth.uid()) = user_id)', t || '_insert_own', t);
    execute format('create policy %I on public.%I for update to authenticated
                    using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t || '_update_own', t);
  end loop;
end;
$$;
-- no delete policy: clients soft-delete with deleted_at
