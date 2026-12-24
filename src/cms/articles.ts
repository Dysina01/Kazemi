import { createClient } from "@supabase/supabase-js";
import { supabasePublishableKey, supabaseUrl } from "@/lib/supabase/env";

const client = createClient(supabaseUrl, supabasePublishableKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

export type ArticleSummary = {
  title: string;
  description: string;
  category: string;
  href?: string;
  date?: string;
  cover?: string;
};

const summaryFields = "slug,title_en,title_fa,excerpt_en,excerpt_fa,article_type,cover_url,published_at";

type ArticleRow = {
  slug: string;
  title_en: string;
  title_fa: string;
  excerpt_en: string;
  excerpt_fa: string;
  article_type: string;
  cover_url: string;
  published_at: string | null;
};

function toSummary(row: ArticleRow): ArticleSummary {
  return {
    title: row.title_en || row.title_fa,
    description: row.excerpt_en || row.excerpt_fa,
    category: row.article_type,
    href: `/articles/${encodeURIComponent(row.slug)}`,
    date: row.published_at ?? undefined,
    cover: row.cover_url || undefined,
  };
}

export async function getPublishedArticles(limit?: number): Promise<ArticleSummary[]> {
  let query = client.from("articles").select(summaryFields).eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false }).order("slug");
  if (limit) query = query.limit(limit);
  const { data } = await query;
  return (data ?? []).map(toSummary);
}

export type ArticleReaderEntry = ArticleSummary & { body?: string };

export async function getArticleArchive(): Promise<ArticleReaderEntry[]> {
  const { data } = await client.from("articles").select(`${summaryFields},body_en,body_fa`)
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false }).order("slug");
  return (data ?? []).map((row) => ({ ...toSummary(row), body: row.body_en || row.body_fa }));
}

export async function getPublishedArticle(slug: string) {
  const { data } = await client.from("articles").select(`${summaryFields},body_en,body_fa`)
    .eq("status", "published").eq("slug", slug).maybeSingle();
  return data ? { ...toSummary(data), body: data.body_en || data.body_fa } : null;
}
