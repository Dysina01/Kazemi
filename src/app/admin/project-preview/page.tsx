"use client";

import { useEffect, useState } from "react";
import ProjectCaseStudy from "@/components/project/ProjectCaseStudy";
import type { Project } from "@/sanity/types";
import "../../projects/[slug]/project.css";

export default function ProjectPreviewPage() {
  const [project, setProject] = useState<Project | null>(null);

  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.origin !== window.location.origin || event.source !== window.parent || event.data?.type !== "cms:project-preview") return;
      const next = event.data.project;
      if (next && typeof next === "object" && Array.isArray(next.sections) && Array.isArray(next.facts)) setProject(next as Project);
    }
    window.addEventListener("message", receive);
    window.parent.postMessage({ type: "cms:project-preview-ready" }, window.location.origin);
    return () => window.removeEventListener("message", receive);
  }, []);

  return project ? <ProjectCaseStudy project={project} preview /> : <p style={{ padding: 32, color: "#717880" }}>پیش‌نمایش پروژه در حال آماده‌شدن است…</p>;
}
