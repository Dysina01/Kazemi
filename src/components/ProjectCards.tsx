"use client";

import Image from "next/image";
import { m, useReducedMotion } from "motion/react";
import type { CSSProperties } from "react";
import type { HomepageProject } from "@/cms/projects";

export function ProjectCards({ projects }: { projects: HomepageProject[] }) {
  const reduceMotion = useReducedMotion();
  const cardReveal = reduceMotion ? false : { opacity: 0, y: 54, rotateX: 9, rotateY: 0, scale: .96, filter: "blur(10px)" };
  return (
      <div className="project-grid">{projects.map((project, i) => (
        <m.a href={`/projects/${project.slug}`} className="project-card" style={{ "--reveal-delay": `${i * 90}ms`, transformPerspective: 1100 } as CSSProperties} key={project.id} initial={cardReveal} whileInView={{ opacity: 1, y: 0, rotateX: 0, rotateY: 0, scale: 1, filter: "blur(0px)" }} viewport={{ once: true, amount: .24 }} whileHover={reduceMotion ? undefined : { y: -8, rotateX: 0, scale: 1.012 }} whileTap={reduceMotion ? undefined : { scale: .985 }} transition={{ opacity: { duration: .7, delay: Math.min(i * .12, .36) }, y: { type: "spring", stiffness: 72, damping: 17, mass: .85, delay: Math.min(i * .12, .36) }, rotateX: { type: "spring", stiffness: 72, damping: 17, delay: Math.min(i * .12, .36) }, scale: { duration: .85, ease: [.22, 1, .36, 1], delay: Math.min(i * .12, .36) }, filter: { duration: .75, delay: Math.min(i * .12, .36) } }} aria-label={`Open ${project.title}`}>
          <m.span className={`project-cover project-art theme-${["violet", "blue", "graphite"][i % 3]}`} initial={reduceMotion ? false : { clipPath: "inset(10% 8% 10% 8% round 16px)", scale: .94 }} whileInView={{ clipPath: "inset(0% 0% 0% 0% round 16px)", scale: 1 }} viewport={{ once: true, amount: .24 }} transition={{ duration: .9, delay: Math.min(i * .12, .36) + .08, ease: [.22, 1, .36, 1] }}>
            {project.hero?.src ? <Image className="project-cover-image" src={project.hero.src} alt={project.hero.alt || project.title} fill sizes="(max-width: 600px) calc(100vw - 64px), (max-width: 900px) calc(100vw - 80px), (max-width: 1248px) calc((100vw - 144px) / 2), 552px" quality={100} unoptimized /> : <><span className="project-art-grid" /><span className="project-art-orb" /><span className="project-art-panel"><i /><i /><i /></span></>}
          </m.span>
          <span className="project-meta"><strong>{project.title}</strong><small>{project.description || project.category}</small>{project.year && <span className="project-year">{project.year}</span>}</span>
        </m.a>
      ))}</div>
  );
}
