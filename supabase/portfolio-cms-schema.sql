-- Portfolio CMS: run once in Supabase SQL Editor.
-- Create the first user in Authentication > Users, then add their id to cms_admins.
create extension if not exists pgcrypto;

create table if not exists public.cms_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_cms_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.cms_admins where user_id = auth.uid());
$$;
revoke all on function public.is_cms_admin() from public;
grant execute on function public.is_cms_admin() to anon, authenticated;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title_fa text not null,
  title_en text not null default '',
  slug text not null unique,
  category_fa text not null default '',
  category_en text not null default '',
  year integer,
  summary_fa text not null default '',
  summary_en text not null default '',
  overview_fa text not null default '',
  overview_en text not null default '',
  overview_images jsonb not null default '[]'::jsonb,
  solution_fa text not null default '',
  solution_en text not null default '',
  solution_images jsonb not null default '[]'::jsonb,
  results_fa text not null default '',
  results_en text not null default '',
  results_images jsonb not null default '[]'::jsonb,
  cover_url text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.projects add column if not exists overview_fa text not null default '';
alter table public.projects add column if not exists overview_en text not null default '';
alter table public.projects add column if not exists overview_images jsonb not null default '[]'::jsonb;
alter table public.projects add column if not exists solution_fa text not null default '';
alter table public.projects add column if not exists solution_en text not null default '';
alter table public.projects add column if not exists solution_images jsonb not null default '[]'::jsonb;
alter table public.projects add column if not exists results_fa text not null default '';
alter table public.projects add column if not exists results_en text not null default '';
alter table public.projects add column if not exists results_images jsonb not null default '[]'::jsonb;
alter table public.projects add column if not exists content_sections jsonb not null default '[]'::jsonb check (jsonb_typeof(content_sections) = 'array');

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  title_fa text not null,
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
  content_type text not null default 'seed' check (content_type in ('seed','experiment','unfinished')),
  project_status text not null default 'seed' check (project_status in ('seed','exploring','prototype','paused','archived','revived')),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  sort_order integer not null default 0,
  cover_image text not null default '',
  thumbnail_image text not null default '',
  started_at text,
  last_activity_date date,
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
create index if not exists lab_posts_public_order_index on public.lab_posts (sort_order asc, published_at desc) where status = 'published';

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '""'::jsonb,
  updated_at timestamptz not null default now()
);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
drop trigger if exists projects_touch_updated_at on public.projects;
create trigger projects_touch_updated_at before update on public.projects for each row execute function public.touch_updated_at();
drop trigger if exists articles_touch_updated_at on public.articles;
create trigger articles_touch_updated_at before update on public.articles for each row execute function public.touch_updated_at();
drop trigger if exists lab_posts_touch_updated_at on public.lab_posts;
create trigger lab_posts_touch_updated_at before update on public.lab_posts for each row execute function public.touch_updated_at();
drop trigger if exists settings_touch_updated_at on public.site_settings;
create trigger settings_touch_updated_at before update on public.site_settings for each row execute function public.touch_updated_at();

alter table public.cms_admins enable row level security;
alter table public.projects enable row level security;
alter table public.articles enable row level security;
alter table public.lab_posts enable row level security;
alter table public.site_settings enable row level security;

drop policy if exists "Admins can read their membership" on public.cms_admins;
create policy "Admins can read their membership" on public.cms_admins for select to authenticated using (user_id = auth.uid());

drop policy if exists "Published projects are public" on public.projects;
create policy "Admins can read project drafts" on public.projects for select to authenticated using (public.is_cms_admin());
drop policy if exists "Admins manage projects" on public.projects;
create policy "Admins manage projects" on public.projects for all to authenticated using (public.is_cms_admin()) with check (public.is_cms_admin());

drop policy if exists "Published articles are public" on public.articles;
create policy "Published articles are public" on public.articles for select to anon, authenticated using (status = 'published' or public.is_cms_admin());
drop policy if exists "Admins manage articles" on public.articles;
create policy "Admins manage articles" on public.articles for all to authenticated using (public.is_cms_admin()) with check (public.is_cms_admin());

drop policy if exists "Published Lab posts are public" on public.lab_posts;
create policy "Published Lab posts are public" on public.lab_posts for select to anon, authenticated using (status = 'published' or public.is_cms_admin());
drop policy if exists "Admins manage Lab posts" on public.lab_posts;
create policy "Admins manage Lab posts" on public.lab_posts for all to authenticated using (public.is_cms_admin()) with check (public.is_cms_admin());

drop policy if exists "Site settings are public to read" on public.site_settings;
create policy "Site settings are public to read" on public.site_settings for select to anon, authenticated using (true);
drop policy if exists "Admins manage settings" on public.site_settings;
create policy "Admins manage settings" on public.site_settings for all to authenticated using (public.is_cms_admin()) with check (public.is_cms_admin());

grant select on public.projects, public.articles, public.lab_posts, public.site_settings to anon, authenticated;
grant insert, update, delete on public.projects, public.articles, public.lab_posts, public.site_settings to authenticated;
grant select on public.cms_admins to authenticated;
grant usage on schema public to anon, authenticated;

create table if not exists public.published_projects (
  project_id uuid primary key references public.projects(id) on delete cascade,
  slug text not null unique,
  sort_order integer not null default 0,
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
  published_at timestamptz not null default now()
);
alter table public.published_projects enable row level security;
drop policy if exists "Published project snapshots are public" on public.published_projects;
create policy "Published project snapshots are public" on public.published_projects for select to anon, authenticated using (true);
drop policy if exists "Admins can publish project snapshots" on public.published_projects;
create policy "Admins can publish project snapshots" on public.published_projects for insert to authenticated with check (public.is_cms_admin());
drop policy if exists "Admins can update project snapshots" on public.published_projects;
create policy "Admins can update project snapshots" on public.published_projects for update to authenticated using (public.is_cms_admin()) with check (public.is_cms_admin());
drop policy if exists "Admins can unpublish project snapshots" on public.published_projects;
create policy "Admins can unpublish project snapshots" on public.published_projects for delete to authenticated using (public.is_cms_admin());
grant select on public.published_projects to anon, authenticated;
grant insert, update, delete on public.published_projects to authenticated;

insert into public.published_projects (project_id, slug, sort_order, snapshot, published_at)
select p.id, p.slug, p.sort_order, to_jsonb(p), coalesce(p.published_at, now()) from public.projects p where p.status = 'published'
on conflict (project_id) do nothing;

create table if not exists public.project_versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
  label text not null default 'ذخیره دستی',
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists project_versions_project_created_index on public.project_versions (project_id, created_at desc);
alter table public.project_versions enable row level security;
drop policy if exists "Admins can read project versions" on public.project_versions;
create policy "Admins can read project versions" on public.project_versions for select to authenticated using (public.is_cms_admin());
drop policy if exists "Admins can create project versions" on public.project_versions;
create policy "Admins can create project versions" on public.project_versions for insert to authenticated with check (created_by = auth.uid() and public.is_cms_admin());
drop policy if exists "Admins can delete project versions" on public.project_versions;
create policy "Admins can delete project versions" on public.project_versions for delete to authenticated using (public.is_cms_admin());
grant select, insert, delete on public.project_versions to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-media', 'portfolio-media', true, 15728640, array['image/jpeg','image/png','image/webp','image/gif','image/avif','application/pdf'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Portfolio images are public" on storage.objects;
create policy "Portfolio images are public" on storage.objects for select to anon, authenticated using (bucket_id = 'portfolio-media');
drop policy if exists "Admins upload portfolio images" on storage.objects;
create policy "Admins upload portfolio images" on storage.objects for insert to authenticated with check (bucket_id = 'portfolio-media' and public.is_cms_admin());
drop policy if exists "Admins update portfolio images" on storage.objects;
create policy "Admins update portfolio images" on storage.objects for update to authenticated using (bucket_id = 'portfolio-media' and public.is_cms_admin()) with check (bucket_id = 'portfolio-media' and public.is_cms_admin());
drop policy if exists "Admins delete portfolio images" on storage.objects;
create policy "Admins delete portfolio images" on storage.objects for delete to authenticated using (bucket_id = 'portfolio-media' and public.is_cms_admin());
