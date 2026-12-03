-- ESQUEMA UNIFICADO SUPABASE (GARRA NOC <-> APK KOTLIN NATIVO)
-- Inclui idempotencia offline (client_sync_id) e RBAC/RLS por perfil

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null default 'tecnico' check (role in ('admin', 'supervisor', 'tecnico', 'vendedor')),
  tenant_id text not null default 'garra-sapucai',
  updated_at timestamptz not null default now()
);

create table if not exists public.work_orders (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null default 'garra-sapucai',
  code text not null,
  client_name text not null,
  address text not null,
  lat double precision,
  lng double precision,
  status text not null default 'open' check (status in ('open', 'en_route', 'in_progress', 'done', 'approved')),
  assigned_to uuid references public.profiles(id),
  notes text default '',
  voice_transcript text default '',
  attachments_json jsonb not null default '[]'::jsonb,
  client_sync_id text unique,
  updated_at timestamptz not null default now()
);

create table if not exists public.fleet_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null default 'garra-sapucai',
  user_id uuid references public.profiles(id),
  vehicle_label text not null,
  event_type text not null check (event_type in ('checkin', 'checkout', 'odometer', 'alert')),
  lat double precision,
  lng double precision,
  odometer_km numeric(10,1),
  notes text default '',
  client_sync_id text unique,
  recorded_at timestamptz not null default now()
);

create table if not exists public.commercial_records (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null default 'garra-sapucai',
  owner_id uuid references public.profiles(id),
  kind text not null check (kind in ('quote', 'sale', 'prospect_visit')),
  contact_name text not null,
  phone text default '',
  amount_cents bigint not null default 0,
  status text not null default 'draft',
  summary text default '',
  next_action_at timestamptz,
  client_sync_id text unique,
  updated_at timestamptz not null default now()
);

create table if not exists public.financial_entries (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null default 'garra-sapucai',
  owner_id uuid references public.profiles(id),
  entry_type text not null check (entry_type in ('income', 'expense')),
  category text not null,
  description text not null,
  amount_cents bigint not null,
  source text not null default 'manual' check (source in ('manual', 'os', 'sale', 'notification_rule')),
  occurred_on date not null default current_date,
  client_sync_id text unique,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.work_orders enable row level security;
alter table public.fleet_events enable row level security;
alter table public.commercial_records enable row level security;
alter table public.financial_entries enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

create policy "work_orders_tenant_access" on public.work_orders
  for all using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.tenant_id = work_orders.tenant_id
    )
  ) with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.tenant_id = work_orders.tenant_id
    )
  );

create policy "fleet_events_tenant_access" on public.fleet_events
  for all using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.tenant_id = fleet_events.tenant_id
    )
  ) with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.tenant_id = fleet_events.tenant_id
    )
  );

create policy "commercial_records_tenant_access" on public.commercial_records
  for all using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.tenant_id = commercial_records.tenant_id
    )
  ) with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.tenant_id = commercial_records.tenant_id
    )
  );

create policy "financial_entries_tenant_access" on public.financial_entries
  for all using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.tenant_id = financial_entries.tenant_id
    )
  ) with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.tenant_id = financial_entries.tenant_id
    )
  );
