-- ORVANTA PostgreSQL schema
-- Run against your PostgreSQL database before deploying.
create extension if not exists pgcrypto;

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  full_name varchar(120) not null,
  company varchar(180),
  email varchar(254) not null,
  country varchar(100) not null,
  website text,
  service varchar(120) not null,
  project_title varchar(180),
  budget varchar(80),
  deadline date,
  description text not null,
  status varchar(24) not null default 'new'
    check (status in ('new','contacted','in_progress','completed','archived'))
);
create index if not exists inquiries_created_at_idx on public.inquiries (created_at desc);
create index if not exists inquiries_status_created_at_idx on public.inquiries (status, created_at desc);

create table if not exists public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  title varchar(180) not null,
  category varchar(100) not null,
  summary text not null default '',
  image_url text,
  project_url text,
  is_published boolean not null default false
);
create index if not exists portfolio_published_created_at_idx on public.portfolio_items (is_published, created_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;
