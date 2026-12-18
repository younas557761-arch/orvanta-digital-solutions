# ORVANTA — backend activation

## What is included
- Static responsive agency website.
- Supabase inquiry database schema.
- Secure admin dashboard using Supabase Auth (no public admin password in source).
- Privacy and Terms pages.
- Contact form stores inquiries in Supabase when configured.

## Required one-time setup (free tier)
1. Create a Supabase project at https://supabase.com/dashboard.
2. Open SQL Editor and run all contents of `supabase-schema.sql`.
3. In Project Settings → API, copy the Project URL and anon/public key.
4. In Vercel project Settings → Environment Variables, add:
   - `SUPABASE_URL` = Project URL
   - `SUPABASE_ANON_KEY` = anon/public key
   Apply to Production, Preview and Development, then redeploy.
5. In Supabase Authentication → Users, create your own admin user. Disable public signups.
6. Admin dashboard: `/admin.html`. Sign in with that Supabase user.

## Important security
- Never put the Supabase service-role key in website code or browser environment variables.
- The SQL intentionally provides public INSERT only. Public visitors cannot read or change inquiries.
- Admin reads/status changes require a secure server-side service role or a carefully configured authenticated RLS policy. This starter dashboard uses authenticated client access; add the admin-only policy below after creating the admin user and replacing the email with your actual admin email:

```sql
create policy "Admin can manage inquiries" on public.inquiries
for all to authenticated
using ((auth.jwt() ->> 'email') = 'YOUR_ADMIN_EMAIL')
with check ((auth.jwt() ->> 'email') = 'YOUR_ADMIN_EMAIL');
```
Replace the placeholder email before running. This policy grants management only to that exact authenticated email.

## Deploy
Import `younas557761-arch/orvanta-digital-solutions` into Vercel. Framework preset: Other. Build command: leave empty. Output directory: `.`.
