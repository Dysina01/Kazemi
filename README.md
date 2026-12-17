# Parnaz Kazemi portfolio

Portfolio website built with Next.js, React, TypeScript, and Supabase. The Portfolio CMS is installed in this repository under `cms/` and served at `/admin`; its original source repository remains separate and unchanged.

## Local development

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and add the dedicated Supabase project URL and publishable/anon key.
3. Run `npm run dev` and open `http://localhost:3000/admin`.

The public project pages read only published snapshots from `published_projects`. Drafts stay in the CMS. When the database is empty or credentials are not configured, the portfolio keeps its existing page content and displays no sample project cards.

## Existing CMS Supabase

Use the same Supabase project already connected to the existing Portfolio CMS. Do not create another Supabase project for this integration. The schema reference is available at [`supabase/portfolio-cms-schema.sql`](supabase/portfolio-cms-schema.sql); only apply it if the existing CMS database is missing a required table or policy, after checking the current schema first.

Then:

1. Keep the existing CMS owner's Supabase Auth account and admin membership.
2. If the existing project is missing the CMS admin record, add that user's UUID to `public.cms_admins` using the SQL Editor:

   ```sql
   insert into public.cms_admins (user_id)
   values ('YOUR_AUTH_USER_UUID');
   ```

3. Point the Next.js app and browser CMS to the existing CMS project's URL and publishable/anon key using the environment variables below. Never put a service-role key in these variables.
4. Sign in at `/admin` with the existing CMS account. Published project pages will be available at `/projects/{slug}` and the three projects at the top of the existing order will appear in the homepage project area.

## Build and run

```bash
npm run build
npm start
```

The build prepares the static CMS files and exposes them at `/admin`. Keep the CMS source in `cms/`; generated browser files are copied to `public/admin` during development and builds.
