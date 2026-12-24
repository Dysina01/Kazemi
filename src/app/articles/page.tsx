import { getPublishedArticles } from "@/cms/articles";
import { getHomeContent } from "@/cms/site-content";
import { BlogCard } from "@/components/blog/ArticleCards";
import { articleTeasers } from "@/components/blog/article-teasers";

export const dynamic = "force-dynamic";
export const metadata = { title: "Articles — Parnaz Kazemi" };

export default async function ArticlesPage() {
  const [articles, home] = await Promise.all([getPublishedArticles(), getHomeContent()]);
  const entries = articles.length ? articles : articleTeasers(home.thoughts);

  return (
    <main className="blog-section blog-archive">
      <header className="blog-section__heading">
        <h1>All Articles</h1>
        <a className="button works-button" href="/#thoughts">Back to home</a>
      </header>
      <div className="blog-section__grid">
        {entries.map((article) => <BlogCard article={article} showDescription key={article.href ?? article.title} />)}
      </div>
    </main>
  );
}
