-- ORVANTA Digital Solutions — Supabase setup
-- Run this entire script in Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.inquiries (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 full_name text not null,
 company text,
 email text not null,
 country text not null,
 website text,
 service text not null,
 project_title text,
 budget text,
 deadline date,
 description text not null,
 status text not null default 'new' check (status in ('new','in_progress','completed','archived'))
);
alter table public.inquiries enable row level security;
drop policy if exists "Public can submit inquiries" on public.inquiries;
create policy "Public can submit inquiries" on public.inquiries for insert to anon, authenticated
with check (char_length(full_name) between 2 and 120 and char_length(email) between 5 and 254 and char_length(description) between 10 and 10000);
-- No public SELECT/UPDATE/DELETE policies: only authenticated admins with appropriate grants can manage records.
