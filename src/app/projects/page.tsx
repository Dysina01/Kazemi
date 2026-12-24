import Image from "next/image";
import Link from "next/link";
import { getPublishedProjectCards } from "@/cms/projects";
import { getHomeContent } from "@/cms/site-content";
import { ProjectsShell } from "./ProjectsShell";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Projects — Parnaz Kazemi" };

export default async function ProjectsPage() {
  const [projects, home] = await Promise.all([getPublishedProjectCards(), getHomeContent()]);

  return (
    <ProjectsShell footer={home.footer}>
      <div className="works-heading"><h1>My Projects</h1></div>
      {projects.length ? (
        <div className="project-grid">
          {projects.map(({ id, slug, title, hero, description, category, year }) => (
            <Link href={`/projects/${slug}`} key={id} className="project-card">
              <span className="project-cover project-art theme-violet">
                {hero?.src ? (
                  <Image className="project-cover-image" src={hero.src} alt={hero.alt || ""} fill sizes="(max-width: 700px) calc(100vw - 64px), (max-width: 1248px) calc((100vw - 136px) / 2), 552px" unoptimized />
                ) : <><span className="project-art-grid" /><span className="project-art-orb" /></>}
              </span>
              <span className="project-meta">
                <strong>{title}</strong>
                <small>{description || category}</small>
                {year && <span className="project-year">{year}</span>}
              </span>
            </Link>
          ))}
        </div>
      ) : <p>No published projects are available.</p>}
    </ProjectsShell>
  );
}
