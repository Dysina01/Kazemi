import Image from "next/image";
import type { ArticleSummary } from "@/cms/articles";

export const blogCover = "/articles/featured.webp";

export function ArticleMeta({ category, date }: Pick<ArticleSummary, "category" | "date">) {
  const published = date ? new Date(date) : null;
  return (
    <div className="blog-card__meta">
      <span className="blog-card__badge">{category}</span>
      {published && !Number.isNaN(published.getTime()) && (
        <time dateTime={date}>{new Intl.DateTimeFormat("en-US", {
          month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
        }).format(published)}</time>
      )}
    </div>
  );
}

export function BlogCard({ article, featured = false, showDescription = featured }: {
  article: ArticleSummary;
  featured?: boolean;
  showDescription?: boolean;
}) {
  const body = (
    <>
      <div className="blog-card__copy">
        <h3 dir="auto">{article.title}</h3>
        {showDescription && article.description && <p className="blog-card__description" dir="auto">{article.description}</p>}
        {featured && <Image className="blog-card__divider" src="/articles/divider.svg" alt="" width={463} height={48} unoptimized />}
        <ArticleMeta category={article.category} date={article.date} />
      </div>
      {featured && (
        <div className="blog-card__image">
          <Image
            src={article.cover ?? blogCover}
            alt=""
            fill
            sizes="(max-width: 700px) calc(100vw - 56px), 499px"
            unoptimized={!!article.cover}
          />
        </div>
      )}
    </>
  );
  const className = featured ? "blog-card blog-card--featured" : "blog-card blog-card--compact";
  return article.href
    ? <a className={className} href={article.href}>{body}</a>
    : <article className={className}>{body}</article>;
}
