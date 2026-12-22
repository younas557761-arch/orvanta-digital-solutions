import { Pool } from "pg";

let pool;
let schemaPromise;

function databaseUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL;
}

export function getPool() {
  const connectionString = databaseUrl();
  if (!connectionString) throw new Error("Database connection is not configured");
  if (!pool) pool = new Pool({
    connectionString,
    ssl: process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 10000
  });
  return pool;
}

// Idempotent setup. Existing inquiry records remain general inquiries.
export async function ensureSchema() {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      const db = getPool();
      await db.query(`
        create table if not exists public.inquiries (
          id uuid primary key default gen_random_uuid(),
          created_at timestamptz not null default now(),
          inquiry_type varchar(32) not null default 'general_inquiry'
            check (inquiry_type in ('general_inquiry','online_service','project_submission')),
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
        )
      `);
      await db.query("alter table public.inquiries add column if not exists inquiry_type varchar(32) not null default 'general_inquiry'");
      await db.query("create index if not exists inquiries_created_at_idx on public.inquiries (created_at desc)");
      await db.query("create index if not exists inquiries_status_created_at_idx on public.inquiries (status, created_at desc)");
      await db.query("create index if not exists inquiries_type_created_at_idx on public.inquiries (inquiry_type, created_at desc)");
      await db.query(`
        create table if not exists public.client_accounts (
          id uuid primary key default gen_random_uuid(),
          created_at timestamptz not null default now(),
          full_name varchar(120) not null,
          email varchar(254) not null unique,
          password_hash text not null,
          active boolean not null default true
        )
      `);
      await db.query("alter table public.client_accounts add column if not exists company_name varchar(180)");
      await db.query("alter table public.client_accounts add column if not exists phone varchar(40)");
      await db.query("alter table public.client_accounts add column if not exists website text");
      await db.query("create index if not exists client_accounts_email_idx on public.client_accounts (lower(email))");
      await db.query(`
        create table if not exists public.project_deliverables (
          id uuid primary key default gen_random_uuid(),
          created_at timestamptz not null default now(),
          inquiry_id uuid not null references public.inquiries(id) on delete cascade,
          client_email varchar(254) not null,
          file_name varchar(255) not null,
          public_id text not null,
          resource_type varchar(16) not null default 'raw',
          delivery_type varchar(24) not null default 'authenticated',
          file_format varchar(32),
          bytes bigint,
          unique(public_id)
        )
      `);
      await db.query("create index if not exists project_deliverables_inquiry_idx on public.project_deliverables (inquiry_id, created_at desc)");
      await db.query(`
        create table if not exists public.client_reviews (
          id uuid primary key default gen_random_uuid(),
          created_at timestamptz not null default now(),
          inquiry_id uuid not null references public.inquiries(id) on delete cascade,
          client_email varchar(254) not null,
          review text not null check (char_length(review) between 3 and 2000)
        )
      `);
      await db.query("create index if not exists client_reviews_inquiry_idx on public.client_reviews (inquiry_id, created_at desc)");
      await db.query(`
        create table if not exists public.portfolio_items (
          id uuid primary key default gen_random_uuid(),
          created_at timestamptz not null default now(),
          title varchar(180) not null,
          category varchar(100) not null,
          summary text not null default '',
          image_url text,
          project_url text,
          is_published boolean not null default false
        )
      `);
      await db.query("create index if not exists portfolio_published_created_at_idx on public.portfolio_items (is_published, created_at desc)");
    })().catch(error => {
      schemaPromise = undefined;
      throw error;
    });
  }
  return schemaPromise;
}
