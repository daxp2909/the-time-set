-- THE TIME SET — 001_init.sql
-- Core tables: broadcast cache, share links, fact-check audit log.
-- Apply via Supabase SQL editor or CLI. Server (service role) writes; public reads only.

create table if not exists public.broadcasts (
  id bigint generated always as identity primary key,
  target_date date not null,
  city text not null default 'Surat',
  lat double precision not null,
  lon double precision not null,
  payload jsonb not null,                -- full fact-card bundle for the date
  coverage_gate_triggered boolean not null default false,
  script_status text not null default 'raw',  -- raw | generated | validated | human_reviewed
  generated_at timestamptz not null default now(),
  unique (target_date, city)
);

create table if not exists public.shares (
  id uuid primary key default gen_random_uuid(),
  short_code text unique not null,       -- /w/{short_code}
  target_date date not null,
  city text not null,
  view_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.factcheck_log (
  id bigint generated always as identity primary key,
  target_date date,
  claim text not null,
  verdict text not null,                 -- supported | rejected | uncertain
  evidence_ids text[],                   -- fact-card IDs backing a "supported" verdict
  created_at timestamptz not null default now()
);
-- Every FACT CHECK rejection lands here: the audit trail is part of the product story.

-- Row Level Security: public read, no public write (server uses service role)
alter table public.broadcasts enable row level security;
alter table public.shares enable row level security;
alter table public.factcheck_log enable row level security;

create policy "public read broadcasts" on public.broadcasts for select using (true);
create policy "public read shares" on public.shares for select using (true);
-- factcheck_log intentionally has NO public policy (audit data, service-role only)
