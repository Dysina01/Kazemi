import { createClient as createPublicClient } from "@supabase/supabase-js";
import { cache } from "react";
import type { Project, ProjectAsset, ProjectSection } from "@/sanity/types";
import { supabasePublishableKey, supabaseUrl } from "@/lib/supabase/env";

export type ProjectRecord = Project & {
  id: string;
  status: "draft" | "published" | "hidden" | "archived";
  featured: boolean;
  sortOrder: number;
};

const publicClient = supabaseUrl && supabasePublishableKey
  ? createPublicClient(supabaseUrl, supabasePublishableKey, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

const object = (value: unknown): Record<string, unknown> => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const string = (...values: unknown[]): string => {
  const value = values.find((candidate) => typeof candidate === "string" && candidate.trim());
  return typeof value === "string" ? value : "";
};
const lines = (value: unknown) => string(value).split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
const asset = (value: unknown, fallbackAlt = ""): ProjectAsset | undefined => {
  if (typeof value === "string") return value ? { src: value, alt: fallbackAlt, width: 1600, height: 1000 } : undefined;
  const item = object(value);
  const src = string(item.src, item.url, item.image_src);
  return src ? { src, alt: string(item.alt, item.image_alt, fallbackAlt), width: Number(item.width) || 1600, height: Number(item.height) || 1000 } : undefined;
};
const images = (value: unknown, alt: string) => Array.isArray(value) ? value.map((entry) => asset(entry, alt)).filter((entry): entry is ProjectAsset => Boolean(entry)) : [];

function mapSection(raw: unknown, index: number): ProjectSection[] {
  const block = object(raw);
  const type = string(block.type);
  const title = string(block.title_en, block.title_fa, block.title);
  const id = string(block.id) || `section-${index + 1}`;
  const key = id;
  const body = lines(block.body_en || block.body_fa);
  const blockImages = images(block.images, title || "Project image");
  if (type === "text" || type === "note" || type === "columns") {
    const text = type === "columns"
      ? [string(block.left_title), string(block.left_body), string(block.right_title), string(block.right_body)].filter(Boolean).join("\n\n")
      : string(block.body_en, block.body_fa);
    const media = asset(block.image_src, string(block.image_alt, title));
    const section: ProjectSection[] = [{ _key: key, _type: "contentSection", id, label: title || id, heading: title || id, body: lines(text), showInNavigation: true, ...(media ? { media } : {}) }];
    if (blockImages.length) section.push({ _key: `${key}-gallery`, _type: "gallerySection", items: blockImages.map((image, imageIndex) => ({ ...image, _key: `${key}-${imageIndex}`, size: "wide" as const })) });
    return section;
  }
  if (type === "gallery" || type === "image") {
    const items = (type === "image" ? [asset(block.image_src, string(block.image_alt, title))].filter((x): x is ProjectAsset => Boolean(x)) : blockImages)
      .map((image, imageIndex) => ({ ...image, _key: `${key}-${imageIndex}`, size: "wide" as const }));
    return items.length ? [{ _key: key, _type: "gallerySection", items }] : [];
  }
  if (type === "quote") {
    const quote = string(block.quote_en, block.quote_fa);
    return quote ? [{ _key: key, _type: "quoteSection", quote, attribution: string(block.author) }] : [];
  }
  if (type === "metrics") {
    const items = (Array.isArray(block.items) ? block.items : []).map((entry, itemIndex) => {
      const metric = object(entry);
      return { _key: `${key}-${itemIndex}`, label: string(metric.label_en, metric.label_fa, metric.label), value: string(metric.value) };
    }).filter((item) => item.label || item.value);
    return items.length ? [{ _key: key, _type: "metricsSection", id, label: title, heading: title, showInNavigation: true, items }] : [];
  }
  if (type === "beforeAfter") {
    const before = asset(block.before_src, string(block.before_alt, "Before"));
    const after = asset(block.after_src, string(block.after_alt, "After"));
    return before && after ? [{ _key: key, _type: "beforeAfterSection", id, label: title, heading: title, showInNavigation: true, before, after }] : [];
  }
  return body.length ? [{ _key: key, _type: "contentSection", id, label: title || id, heading: title || id, body, showInNavigation: true }] : [];
}

export function mapProject(row: Record<string, unknown>): ProjectRecord {
  const snapshot = object(row.snapshot);
  const data = Object.keys(snapshot).length ? snapshot : row;
  const title = string(data.title_en, data.title_fa, data.title);
  const category = string(data.category_en, data.category_fa, data.category);
  const cover = asset(data.cover_url || data.hero, title);
  const contentSections = Array.isArray(data.content_sections) ? data.content_sections : Array.isArray(data.sections) ? data.sections : [];
  const sections = contentSections.flatMap((section, index) => {
    const block = object(section);
    if (typeof block._type === "string") return [block as unknown as ProjectSection];
    return mapSection(section, index);
  });
  const legacySections = [
    ["overview", string(data.overview_en, data.overview_fa)],
    ["solution", string(data.solution_en, data.solution_fa)],
    ["results", string(data.results_en, data.results_fa)],
  ].filter(([, text]) => text).map(([id, text]) => ({ _key: id, _type: "contentSection" as const, id, label: id, heading: id === "overview" ? "Overview" : id === "solution" ? "Solution" : "Results", body: lines(text), showInNavigation: true }));
  const hero = cover || { src: "", alt: title, width: 1600, height: 1000 };
  const allSections = sections.length ? sections : legacySections;
  return {
    id: string(row.project_id, data.id), slug: string(row.slug, data.slug), title,
    category, year: String(data.year || ""), description: string(data.description, data.summary_en, data.summary_fa, data.overview_en, data.overview_fa),
    hero, facts: Array.isArray(data.facts) ? data.facts as ProjectRecord["facts"] : [{ label: "Category", value: category }, { label: "Year", value: String(data.year || "") }].filter((fact) => fact.value),
    sections: allSections, externalUrl: string(data.external_url) || undefined,
    seo: Object.keys(object(data.seo)).length ? object(data.seo) as Project["seo"] : { title: string(data.seo_title, title), description: string(data.seo_description, data.description, data.summary_en, data.summary_fa) },
    status: (string(row.status, data.status) || "published") as ProjectRecord["status"], featured: Boolean(row.featured ?? data.featured ?? true), sortOrder: Number(row.sort_order ?? data.sort_order ?? 0),
  };
}

export const getProject = cache(async (slug: string): Promise<Project | undefined> => {
  if (!publicClient) return undefined;
  const { data, error } = await publicClient.from("published_projects").select("project_id,slug,sort_order,title,category,year,description,hero,facts,sections,external_url,seo,featured,published_at,updated_at")
    .eq("slug", slug).maybeSingle();
  return error || !data ? undefined : mapProject(data);
});

export async function getProjectSlugs(): Promise<string[]> {
  if (!publicClient) return [];
  const { data, error } = await publicClient.from("published_projects").select("slug").order("sort_order");
  return error ? [] : Array.from(new Set((data || []).map(({ slug }) => slug)));
}

export type HomepageProject = Pick<ProjectRecord, "id" | "slug" | "title" | "category" | "description" | "hero" | "year">;

const getProjectCards = cache(async (limit?: number): Promise<HomepageProject[]> => {
  if (!publicClient) return [];
  const query = publicClient.from("published_projects")
    .select("project_id,slug,title,category,year,description,hero")
    .order("sort_order");
  const { data, error } = await (limit === undefined ? query : query.limit(limit));
  if (error || !data) return [];
  return data.map((row) => {
    const { id, slug, title, category, description, hero, year } = mapProject(row);
    return { id, slug, title, category, description, hero, year };
  });
});

export const getHomepageProjects = () => getProjectCards(2);
export const getPublishedProjectCards = () => getProjectCards();
