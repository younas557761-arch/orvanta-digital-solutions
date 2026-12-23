import { getPool, ensureSchema } from "./db";

let setup;
export async function ensureTechnologySchema() {
  if (!setup) setup = (async () => {
    await ensureSchema();
    const db = getPool();
    await db.query(`
      create table if not exists public.technology_products (
        id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
        maker_id uuid not null references public.client_accounts(id) on delete cascade,
        maker_name varchar(120) not null, title varchar(160) not null, tagline varchar(240) not null,
        category varchar(80) not null, website text not null, description text not null, launch_date date,
        status varchar(20) not null default 'pending' check (status in ('pending','approved','rejected')),
        votes integer not null default 0
      )`);
    await db.query(`
      create table if not exists public.technology_product_votes (
        product_id uuid not null references public.technology_products(id) on delete cascade,
        client_id uuid not null references public.client_accounts(id) on delete cascade,
        created_at timestamptz not null default now(), primary key(product_id,client_id)
      )`);
    await db.query(`
      create table if not exists public.technology_jobs (
        id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
        client_id uuid not null references public.client_accounts(id) on delete cascade,
        company_name varchar(180) not null, title varchar(160) not null, job_type varchar(40) not null,
        location varchar(120) not null, budget varchar(100), description text not null,
        apply_email varchar(254) not null,
        status varchar(20) not null default 'pending' check (status in ('pending','approved','rejected'))
      )`);
    await db.query(`
      create table if not exists public.technology_news (
        id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
        title varchar(200) not null, category varchar(80) not null, summary varchar(1200) not null,
        source_name varchar(120), source_url text, published_at timestamptz not null default now(),
        status varchar(20) not null default 'draft' check (status in ('draft','published','archived'))
      )`);
    await db.query("create index if not exists technology_products_public_idx on public.technology_products(status,created_at desc)");
    await db.query("create index if not exists technology_jobs_public_idx on public.technology_jobs(status,created_at desc)");
    await db.query("create index if not exists technology_news_public_idx on public.technology_news(status,published_at desc)");
    await db.query(`
      create table if not exists public.technology_product_comments (
        id uuid primary key default gen_random_uuid(),
        product_id uuid not null references public.technology_products(id) on delete cascade,
        client_id uuid not null references public.client_accounts(id) on delete cascade,
        author_name varchar(120) not null,
        comment text not null check (char_length(comment) between 3 and 1200),
        created_at timestamptz not null default now()
      )
    `);
    await db.query("create index if not exists technology_comments_product_idx on public.technology_product_comments(product_id,created_at desc)");
    await db.query(`
      create table if not exists public.technology_job_applications (
        id uuid primary key default gen_random_uuid(),
        job_id uuid not null references public.technology_jobs(id) on delete cascade,
        applicant_id uuid not null references public.client_accounts(id) on delete cascade,
        applicant_name varchar(120) not null,
        proposal text not null check (char_length(proposal) between 30 and 4000),
        proposed_budget varchar(100),
        availability varchar(120),
        status varchar(20) not null default 'submitted' check (status in ('submitted','shortlisted','accepted','declined')),
        created_at timestamptz not null default now(),
        unique(job_id,applicant_id)
      )
    `);
    await db.query("create index if not exists technology_applications_job_idx on public.technology_job_applications(job_id,created_at desc)");
    await db.query("create index if not exists technology_applications_applicant_idx on public.technology_job_applications(applicant_id,created_at desc)");
    await db.query(`
      create table if not exists public.technology_freelancer_profiles (
        client_id uuid primary key references public.client_accounts(id) on delete cascade,
        display_name varchar(120) not null,
        headline varchar(180) not null,
        skills text not null,
        bio varchar(1600) not null,
        portfolio_url text,
        availability varchar(80),
        visibility boolean not null default true,
        updated_at timestamptz not null default now()
      )
    `);
    await db.query("create index if not exists technology_freelancer_public_idx on public.technology_freelancer_profiles(visibility,updated_at desc)");
    await db.query(`
      create table if not exists public.technology_content_reports (
        id uuid primary key default gen_random_uuid(),
        reporter_id uuid not null references public.client_accounts(id) on delete cascade,
        content_kind varchar(20) not null check (content_kind in ('product','job')),
        content_id uuid not null,
        reason varchar(500) not null,
        created_at timestamptz not null default now(),
        unique(reporter_id,content_kind,content_id)
      )
    `);
    await db.query("create index if not exists technology_reports_content_idx on public.technology_content_reports(content_kind,content_id,created_at desc)");
  })().catch(error => { setup = undefined; throw error; });
  return setup;
}
