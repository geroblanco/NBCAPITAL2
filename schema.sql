create extension if not exists pgcrypto;

create table if not exists properties (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  price text,
  location text,
  area text,
  status text default 'Disponible',
  category text default 'Oportunidad',
  cover_url text,
  created_at timestamptz default now()
);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  name text,
  email text,
  phone text,
  city text,
  client_type text,
  intent text,
  budget text,
  financing text,
  timeline text,
  property_type text,
  zone text,
  investment_goal text,
  property_to_sell text,
  score int default 0,
  priority text default 'baja',
  summary text,
  recommended_action text,
  wants_contact boolean default false,
  meeting_requested boolean default false,
  conversation jsonb default '[]',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists chat_messages (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete cascade,
  role text not null,
  content text not null,
  created_at timestamptz default now()
);

alter table properties enable row level security;
alter table leads enable row level security;
alter table chat_messages enable row level security;

create policy "Public can read properties" on properties for select using (true);
create policy "Authenticated can manage properties" on properties for all to authenticated using (true) with check (true);
create policy "Authenticated can read leads" on leads for select to authenticated using (true);
create policy "Authenticated can manage leads" on leads for all to authenticated using (true) with check (true);
create policy "Authenticated can read chat messages" on chat_messages for select to authenticated using (true);
