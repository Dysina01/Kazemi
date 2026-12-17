-- Align the static Portfolio CMS with Parnaz's live project/site schema.
-- Additive only: existing projects, published project rows, and home content remain intact.

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  title_fa text not null default '',
  title_en text not null default '',
  slug text not null unique,
  excerpt_fa text not null default '',
  excerpt_en text not null default '',
  body_fa text not null default '',
  body_en text not null default '',
  article_type text not null default 'Article',
  reading_time integer not null default 1 check (reading_time between 1 and 120),
  article_images jsonb not null default '[]'::jsonb check (jsonb_typeof(article_images) = 'array'),
  cover_url text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'hidden', 'archived')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lab_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  short_description text not null default '',
  content_type text not null default 'seed' check (content_type in ('seed', 'experiment', 'unfinished')),
  project_status text not null default 'seed' check (project_status in ('seed', 'exploring', 'prototype', 'paused', 'archived', 'revived')),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  sort_order integer not null default 0,
  cover_image text not null default '',
  thumbnail_image text not null default '',
  started_at text,
  last_activity_date text,
  role text not null default '',
  collaborators text not null default '',
  tags text[] not null default '{}',
  external_links jsonb not null default '[]'::jsonb check (jsonb_typeof(external_links) = 'array'),
  related_thoughts uuid[] not null default '{}',
  related_work uuid[] not null default '{}',
  seo_title text not null default '',
  seo_description text not null default '',
  sections jsonb not null default '[]'::jsonb check (jsonb_typeof(sections) = 'array'),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists articles_status_published_index
  on public.articles (status, published_at desc);
create index if not exists lab_posts_public_order_index
  on public.lab_posts (sort_order asc, published_at desc) where status = 'published';

alter table public.projects drop constraint if exists projects_status_check;
alter table public.projects add constraint projects_status_check
  check (status in ('draft', 'published', 'hidden', 'archived'));

alter table public.articles enable row level security;
alter table public.lab_posts enable row level security;

drop policy if exists "Published articles are public" on public.articles;
create policy "Published articles are public"
  on public.articles for select to anon, authenticated
  using (status = 'published' or exists (
    select 1 from public.cms_admins where cms_admins.user_id = (select auth.uid())
  ));
drop policy if exists "Admins manage articles" on public.articles;
create policy "Admins manage articles"
  on public.articles for all to authenticated
  using (exists (select 1 from public.cms_admins where cms_admins.user_id = (select auth.uid())))
  with check (exists (select 1 from public.cms_admins where cms_admins.user_id = (select auth.uid())));

drop policy if exists "Published Lab posts are public" on public.lab_posts;
create policy "Published Lab posts are public"
  on public.lab_posts for select to anon, authenticated
  using (status = 'published' or exists (
    select 1 from public.cms_admins where cms_admins.user_id = (select auth.uid())
  ));
drop policy if exists "Admins manage Lab posts" on public.lab_posts;
create policy "Admins manage Lab posts"
  on public.lab_posts for all to authenticated
  using (exists (select 1 from public.cms_admins where cms_admins.user_id = (select auth.uid())))
  with check (exists (select 1 from public.cms_admins where cms_admins.user_id = (select auth.uid())));

drop policy if exists "Admins can read projects" on public.projects;
create policy "Admins can read projects"
  on public.projects for select to authenticated
  using (exists (select 1 from public.cms_admins where cms_admins.user_id = (select auth.uid())));

drop trigger if exists articles_set_updated_at on public.articles;
create trigger articles_set_updated_at before update on public.articles
  for each row execute function public.set_updated_at();
drop trigger if exists lab_posts_set_updated_at on public.lab_posts;
create trigger lab_posts_set_updated_at before update on public.lab_posts
  for each row execute function public.set_updated_at();

grant select on public.articles, public.lab_posts to anon, authenticated;
grant insert, update, delete on public.articles, public.lab_posts to authenticated;
grant select, insert, update, delete on public.projects to authenticated;

-- CMS uploads use the existing site bucket, including PDF resumes. Do not create a second bucket.
update storage.buckets
set allowed_mime_types = array[
  'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif',
  'video/mp4', 'video/webm', 'application/pdf'
]
where id = 'project-media';

notify pgrst, 'reload schema';
