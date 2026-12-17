# Parnaz Kazemi portfolio

Portfolio website built with Next.js, React, TypeScript, and Supabase. The Portfolio CMS is installed in this repository under `cms/` and served at `/admin`; its original source repository remains separate and unchanged.

## Local development

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and add the dedicated Supabase project URL and publishable/anon key.
3. Run `npm run dev` and open `http://localhost:3000/admin`.

The public project pages read only published snapshots from `published_projects`. Drafts stay in the CMS. When the database is empty or credentials are not configured, the portfolio keeps its existing page content and displays no sample project cards.

## Dedicated Supabase setup

Use a new Supabase project for this site. Do not reuse the previous portfolio's Supabase project. In the new project's SQL Editor, run [`supabase/portfolio-cms-schema.sql`](supabase/portfolio-cms-schema.sql). The schema creates the CMS tables, public published-project snapshots, private admin policies, and the `portfolio-media` storage bucket. It starts without sample content.

Then:

1. In Supabase Authentication, create the CMS owner's user account.
2. Add that user's UUID to `public.cms_admins` using the SQL Editor:

   ```sql
   insert into public.cms_admins (user_id)
   values ('YOUR_AUTH_USER_UUID');
   ```

3. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` for the Next.js server and `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for the browser CMS. The anon/publishable key is intended for browser use; never put a service-role key in these variables.
4. Restart the app. Sign in at `/admin` and publish projects from the CMS. Published project pages will be available at `/projects/{slug}` and the three most recent ordered projects will appear in the homepage project area.

## Build and run

```bash
npm run build
npm start
```

The build prepares the static CMS files and exposes them at `/admin`. Keep the CMS source in `cms/`; generated browser files are copied to `public/admin` during development and builds.
