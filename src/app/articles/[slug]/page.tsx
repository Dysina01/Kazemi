import { notFound } from "next/navigation";
import { getPublishedArticle } from "@/cms/articles";
import { ArticleMeta } from "@/components/blog/ArticleCards";

export const dynamic = "force-dynamic";

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  if (!article) notFound();

  return (
    <main className="blog-section blog-archive blog-article">
      <a className="button works-button" href="/articles">All Articles</a>
      <article>
        <h1 dir="auto">{article.title}</h1>
        <ArticleMeta category={article.category} date={article.date} />
        {article.description && <p dir="auto">{article.description}</p>}
        {article.body && <div className="blog-article__body" dir="auto">{article.body}</div>}
      </article>
    </main>
  );
}
