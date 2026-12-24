import Image from "next/image";
import Link from "next/link";
import { getPublishedArticles, type ArticleSummary } from "@/cms/articles";
import { getHomeContent } from "@/cms/site-content";
import { PortfolioArchive } from "@/components/PortfolioArchive";
import { articleTeasers } from "@/components/blog/article-teasers";

export const dynamic = "force-dynamic";
export const metadata = { title: "Articles — Parnaz Kazemi" };

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
});

function ArticleCard({ article }: { article: ArticleSummary }) {
  const date = article.date ? new Date(article.date) : null;
  const body = (
    <>
      {article.cover && (
        <span className="project-cover project-art">
          <Image className="project-cover-image" src={article.cover} alt="" fill sizes="(max-width: 700px) calc(100vw - 64px), (max-width: 1240px) 50vw, 552px" unoptimized />
        </span>
      )}
      <span className="project-meta">
        <strong dir="auto">{article.title}</strong>
        {article.description && <small dir="auto">{article.description}</small>}
        <span className="project-year">
          {article.category}
          {date && !Number.isNaN(date.getTime()) && (
            <> · <time dateTime={article.date}>{dateFormat.format(date)}</time></>
          )}
        </span>
      </span>
    </>
  );

  return article.href
    ? <Link className="project-card" href={article.href}>{body}</Link>
    : <article className="project-card">{body}</article>;
}

export default async function ArticlesPage() {
  const [articles, home] = await Promise.all([getPublishedArticles(), getHomeContent()]);
  const entries = articles.length ? articles : articleTeasers(home.thoughts);

  return (
    <PortfolioArchive section="articles" footer={home.footer}>
      <div className="works-heading"><h1>My Articles</h1></div>
      {entries.length ? (
        <div className="project-grid">
          {entries.map((article) => <ArticleCard article={article} key={article.href ?? article.title} />)}
        </div>
      ) : <p>No published articles are available.</p>}
    </PortfolioArchive>
  );
}
