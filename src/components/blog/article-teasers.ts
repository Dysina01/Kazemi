import type { ArticleSummary } from "@/cms/articles";
import type { HomeContent } from "@/cms/site-content";

export function articleTeasers(content: HomeContent["thoughts"]): ArticleSummary[] {
  return content.items.map(({ title, description, meta, href }) => {
    const url = href?.trim();
    return {
      title,
      description,
      category: meta?.split("·")[0]?.trim() || "Article",
      href: url && /^(https?:\/\/|\/(?!\/))/.test(url) ? url : undefined,
    };
  });
}
