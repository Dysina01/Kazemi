import { ProjectCards } from "@/components/ProjectCards";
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
        <ProjectCards projects={projects} />
      ) : <p>No published projects are available.</p>}
    </ProjectsShell>
  );
}
