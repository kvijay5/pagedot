-- Pagedot initial schema (Supabase Postgres + Storage)

create type public.user_plan as enum ('free', 'solo_lifetime', 'pro_monthly');
create type public.pin_status as enum ('open', 'resolved');

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  plan public.user_plan not null default 'free',
  billing_customer_id text,
  free_exports_used integer not null default 0 check (free_exports_used >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0 and char_length(name) <= 100),
  domain text not null check (char_length(trim(domain)) > 0 and char_length(domain) <= 255),
  public_key text not null unique,
  archived_at timestamptz,
  slack_webhook_url text,
  notify_email text,
  created_at timestamptz not null default now()
);

create table if not exists public.pins (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  pin_number integer not null check (pin_number > 0),
  comment text not null check (char_length(trim(comment)) > 0 and char_length(comment) <= 2000),
  author_name text,
  page_url text not null,
  viewport_w integer not null check (viewport_w > 0),
  viewport_h integer not null check (viewport_h > 0),
  browser text not null,
  os text not null,
  css_selector text not null,
  click_x_pct numeric(5,2) not null check (click_x_pct >= 0 and click_x_pct <= 100),
  click_y_pct numeric(5,2) not null check (click_y_pct >= 0 and click_y_pct <= 100),
  screenshot_url text,
  status public.pin_status not null default 'open',
  created_at timestamptz not null default now(),
  unique (project_id, pin_number)
);

create index if not exists idx_projects_user_id on public.projects(user_id) where archived_at is null;
create index if not exists idx_projects_public_key on public.projects(public_key);
create index if not exists idx_pins_project_status on public.pins(project_id, status, pin_number);

-- Row Level Security
alter table public.users enable row level security;
alter table public.projects enable row level security;
alter table public.pins enable row level security;

create policy "Users can read own profile"
  on public.users for select
  using (auth.uid() = id);

-- No client-side INSERT/UPDATE policy on public.users: profile, plan, and export-credit
-- writes happen only server-side via SUPABASE_SERVICE_ROLE_KEY.

create policy "Users manage own projects"
  on public.projects for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage pins in own projects"
  on public.pins for all
  using (
    exists (
      select 1 from public.projects p
      where p.id = pins.project_id and p.user_id = auth.uid()
    )
  );

-- Storage bucket for annotated pin screenshots
insert into storage.buckets (id, name, public)
values ('pin-screenshots', 'pin-screenshots', true)
on conflict (id) do nothing;
