import type { Metadata } from "next";
import HomeClient from "./HomeClient";
import { getHomeContent } from "@/cms/site-content";
import { getHomepageProjects } from "@/cms/projects";
import { getPublishedArticles } from "@/cms/articles";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getHomeContent();
  return { title: content.seo.title, description: content.seo.description };
}

export default async function HomePage() {
  const [content, projects, articles] = await Promise.all([getHomeContent(), getHomepageProjects(), getPublishedArticles(4)]);
  return <HomeClient content={content} projects={projects} articles={articles} />;
}
