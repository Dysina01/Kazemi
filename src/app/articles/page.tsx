import Image from "next/image";
import Link from "next/link";
import styles from "./articles.module.css";
import { ArticleCover, ArticleEntrance, ArticleHeading } from "./ArticleMotion";
import { getPublishedArticles, type ArticleSummary } from "@/cms/articles";
import { getHomeContent } from "@/cms/site-content";
import { PortfolioArchive } from "@/components/PortfolioArchive";
import { articleTeasers } from "@/components/blog/article-teasers";

export const dynamic = "force-dynamic";
export const metadata = { title: "Articles — Parnaz Kazemi" };

const previewCovers: Record<string, string> = {
  "Saken Design Process": "/articles/saken.webp",
  "I’m Not a Programmer! But I Built Anyway": "/articles/programmer.webp",
  "Tara Redesign Process": "/articles/tara.webp",
};

function ArticleCard({ article }: { article: ArticleSummary }) {
  const cover = article.cover || previewCovers[article.title];
  const body = (
    <>
      <ArticleCover>
        {cover && (
          <Image
            src={cover}
            alt=""
            fill
            sizes="(max-width: 520px) calc(100vw - 32px), (max-width: 840px) 45vw, 350px"
            unoptimized
          />
        )}
      </ArticleCover>
      <h2 dir="auto">{article.title}</h2>
      {article.description && <p dir="auto">{article.description}</p>}
    </>
  );

  return article.href
    ? <Link className={styles.card} href={article.href}>{body}</Link>
    : <article className={styles.card}>{body}</article>;
}

export default async function ArticlesPage() {
  const [articles, home] = await Promise.all([getPublishedArticles(), getHomeContent()]);
  const entries = articles.length ? articles : articleTeasers(home.thoughts);

  return (
    <PortfolioArchive section="articles" footer={home.footer}>
      <ArticleHeading />
      {entries.length ? (
        <ul className={styles.gallery}>
          {entries.map((article, index) => (
            <ArticleEntrance key={article.href ?? article.title} index={index}>
              <ArticleCard article={article} />
            </ArticleEntrance>
          ))}
        </ul>
      ) : <p>No published articles are available.</p>}
    </PortfolioArchive>
  );
}
