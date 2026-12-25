import Link from "next/link";
import ProjectImage from "./ProjectImage";
import ProjectNavigation from "./ProjectNavigation";
import ProjectSections from "./ProjectSections";
import PreviewBridge from "./PreviewBridge";
import type { Project, ProjectSection } from "@/sanity/types";

function navigationItems(sections: ProjectSection[]) {
  return sections.flatMap((section) => {
    if (!section.hidden && section.showInNavigation && section.id && (section.navLabel || section.label)) {
      return [{ id: section.id, label: section.navLabel || section.label || "" }];
    }
    return [];
  });
}

export default function ProjectCaseStudy({ project, preview = false }: { project: Project; preview?: boolean }) {
  return <main className={`case-page ${preview ? "case-page--preview" : ""}`}>
    {preview ? <PreviewBridge /> : null}
    <ProjectNavigation items={navigationItems(project.sections)} />
    <article className="case-layout">
      <section className="case-hero">
        <header className="case-hero__header">
          {project.category || project.year ? <div className="case-hero__meta">{project.category ? <span>{project.category}</span> : null}{project.category && project.year ? <i aria-hidden="true" /> : null}{project.year ? <span>{project.year}</span> : null}</div> : null}
          <h1>{project.title}</h1><p>{project.description}</p>
        </header>
        {project.hero.src ? <ProjectImage asset={project.hero} priority className="case-hero__media" /> : null}
        {project.facts.length ? <div className="case-facts">{project.facts.map((fact) => <div key={`${fact.label}-${fact.value}`}><h2>{fact.label}</h2><p>{fact.value}</p></div>)}</div> : null}
        {project.externalUrl ? <Link className="case-external-link" href={project.externalUrl} target="_blank" rel="noreferrer">See the website</Link> : null}
      </section>
      <ProjectSections sections={project.sections} />
    </article>
  </main>;
}
