"use client";

import Image from "next/image";
import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import { useEffect, useState, type CSSProperties } from "react";
import type { HomeContent } from "@/cms/site-content";
import type { HomepageProject } from "@/cms/projects";
import type { ArticleSummary } from "@/cms/articles";
import { BlogCard } from "@/components/blog/ArticleCards";
import { articleTeasers } from "@/components/blog/article-teasers";
function useAmbientAnimationVisibility() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;

    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-ambient]"));
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle("ambient-paused", !entry.isIntersecting);
      });
    }, { rootMargin: "160px 0px" });

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);
}

export function Header({ dark, onTheme, projectsPage = false }: { dark: boolean; onTheme: () => void; projectsPage?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const navItems = [["About", "#about"], ["Works", "#works"], ["Thoughts", "#thoughts"], ["Contact", "#contact"]];

  useEffect(() => {
    let compact = false;
    const updateHeader = () => {
      const next = window.scrollY > (compact ? 36 : 72);
      if (next === compact) return;
      compact = next;
      setScrolled(next);
    };

    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    return () => window.removeEventListener("scroll", updateHeader);
  }, []);

  return (
    <header
      className={scrolled ? "portfolio-header portfolio-header--scrolled" : "portfolio-header"}
      data-state={scrolled ? "scrolled" : "hero"}
    >
      <div className="hero-header">
        <button type="button" className="hero-header__utility" aria-label="Switch language">
          <Image src="/assets/language-icon.png" alt="" width={18} height={20} />
          <span>ENG</span>
        </button>

        <nav className="hero-header__nav" aria-label="Primary navigation">
          {navItems.map(([label, href]) => <a key={href} href={projectsPage ? (href === "#works" ? "/projects" : `/${href}`) : href} aria-current={projectsPage && href === "#works" ? "page" : undefined}>{label}</a>)}
        </nav>

        <button type="button" className="hero-header__utility" onClick={onTheme} aria-label="Toggle color theme" aria-pressed={dark}>
          <Image src="/assets/sun-icon.png" alt="" width={20} height={20} />
          <span>{dark ? "Dark" : "Light"}</span>
        </button>
      </div>
    </header>
  );
}

function Hero({ content }: { content: HomeContent["hero"] }) {
  const reduceMotion = useReducedMotion();
  const shapes = [
    "s-0","s-1","s-2","s-3","s-4","s-5","s-6","s-7","s-8","s-9",
    "s-10","s-11","s-12","s-13","s-14","s-15","s-16","s-17","s-18",
    "s-19","s-20","s-21","s-22","s-23","s-24","s-25","s-26",
  ];
  const shadowless = new Set(["s-0", "s-1", "s-2", "s-22", "s-23", "s-24"]);
  const entranceEase = [.22, 1, .36, 1] as const;
  const buttonMotion = reduceMotion ? {} : {
    whileHover: { y: -2, scale: 1.015 },
    whileTap: { y: 0, scale: .985 },
    transition: { type: "spring" as const, stiffness: 250, damping: 22, mass: .72 },
  };
  return (
    <section className="hero" aria-labelledby="hero-title" data-ambient>
      <div className="hero-shapes" aria-hidden="true">
        {shapes.map((shape, i) => <m.i
          className={`${shape}${shadowless.has(shape) ? "" : " is-live"}`}
          style={{ "--pulse-delay": `${(i % 7) * -.58}s` } as CSSProperties}
          key={shape}
          initial={reduceMotion ? false : { opacity: 0, scale: .94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: i * .018, duration: .65, ease: [.22, 1, .36, 1] }}
        />)}
      </div>
      <div className="hero-copy">
        <div className="hero-title-block">
          <m.h1
            id="hero-title"
            initial={reduceMotion ? false : { opacity: .65, y: 18, clipPath: "inset(0% 40% 45% 40%)" }}
            animate={{ opacity: 1, y: 0, clipPath: "inset(0% 0% 0% 0%)", transitionEnd: { clipPath: "none" } }}
            transition={{ duration: .78, ease: entranceEase }}
          >{content.name}</m.h1>
          <m.p
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: .52, delay: .23, ease: entranceEase }}
          >{content.tagline}</m.p>
        </div>
        <m.div
          className="actions"
          initial={reduceMotion ? false : { opacity: 0, y: 18, scale: .96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 190, damping: 20, delay: .38 }}
        >
          <m.a className="button primary" href="#works" {...buttonMotion}>{content.primaryCta}</m.a>
          <m.a className="button" href="#contact" {...buttonMotion}>{content.secondaryCta}</m.a>
        </m.div>
      </div>
    </section>
  );
}

function Works({ content, projects }: { content: HomeContent["projects"]; projects: HomepageProject[] }) {
  const reduceMotion = useReducedMotion();
  const headingInitial = reduceMotion ? false : { opacity: 0, y: 28, filter: "blur(8px)" };
  const headingReveal = { opacity: 1, y: 0, filter: "blur(0px)" };
  const cardReveal = reduceMotion ? false : { opacity: 0, y: 54, rotateX: 9, rotateY: 0, scale: .96, filter: "blur(10px)" };
  return (
    <section className="works" id="works">
      <m.div className="works-heading" initial={headingInitial} whileInView={headingReveal} viewport={{ once: true, amount: .55 }} transition={{ duration: .8, ease: [.22, 1, .36, 1] }}>
        <div className="works-heading-copy">
          <h2>Browse my latest work</h2>
          <p>Explore a selection of products, experiences, and systems I’ve helped shape.</p>
        </div>
        <m.a className="button works-button" href="/projects" whileHover={reduceMotion ? undefined : { y: -3 }} whileTap={reduceMotion ? undefined : { scale: .98 }} transition={{ type: "spring", stiffness: 250, damping: 22 }}>All Projects</m.a>
      </m.div>
      <div className="project-grid">{projects.map((project, i) => (
        <m.a href={`/projects/${project.slug}`} className="project-card" style={{ "--reveal-delay": `${i * 90}ms`, transformPerspective: 1100 } as CSSProperties} key={project.id} initial={cardReveal} whileInView={{ opacity: 1, y: 0, rotateX: 0, rotateY: 0, scale: 1, filter: "blur(0px)" }} viewport={{ once: true, amount: .24 }} whileHover={reduceMotion ? undefined : { y: -8, rotateX: 0, scale: 1.012 }} whileTap={reduceMotion ? undefined : { scale: .985 }} transition={{ opacity: { duration: .7, delay: Math.min(i * .12, .36) }, y: { type: "spring", stiffness: 72, damping: 17, mass: .85, delay: Math.min(i * .12, .36) }, rotateX: { type: "spring", stiffness: 72, damping: 17, delay: Math.min(i * .12, .36) }, scale: { duration: .85, ease: [.22, 1, .36, 1], delay: Math.min(i * .12, .36) }, filter: { duration: .75, delay: Math.min(i * .12, .36) } }} aria-label={`Open ${project.title}`}>
          <m.span className={`project-cover project-art theme-${["violet", "blue", "graphite"][i % 3]}`} initial={reduceMotion ? false : { clipPath: "inset(10% 8% 10% 8% round 16px)", scale: .94 }} whileInView={{ clipPath: "inset(0% 0% 0% 0% round 16px)", scale: 1 }} viewport={{ once: true, amount: .24 }} transition={{ duration: .9, delay: Math.min(i * .12, .36) + .08, ease: [.22, 1, .36, 1] }}>
            {project.hero?.src ? <Image className="project-cover-image" src={project.hero.src} alt={project.hero.alt || project.title} fill sizes="(max-width: 600px) calc(100vw - 64px), (max-width: 900px) calc(100vw - 80px), (max-width: 1248px) calc((100vw - 144px) / 2), 552px" quality={100} unoptimized /> : <><span className="project-art-grid" /><span className="project-art-orb" /><span className="project-art-panel"><i /><i /><i /></span></>}
          </m.span>
          <span className="project-meta"><strong>{project.title}</strong><small>{project.description || project.category}</small>{project.year && <span className="project-year">{project.year}</span>}</span>
        </m.a>
      ))}</div>
    </section>
  );
}

function Process({ content }: { content: HomeContent["process"] }) {
  const reduceMotion = useReducedMotion();
  const [wordmarkFill, setWordmarkFill] = useState(false);
  return (
    <section className="process" aria-label="Product process" data-ambient style={{ perspective: 1200 }}>
      <m.div
        className={`outline-word${wordmarkFill ? " outline-word--fill-once" : ""}`}
        initial={reduceMotion ? false : { opacity: 0, x: "-50%", scale: .72, rotateX: 24, filter: "blur(14px) drop-shadow(0 0 0 rgba(97,95,255,0))", letterSpacing: ".2em", backgroundSize: "0% 100%" }}
        whileInView={{ opacity: .72, x: "-50%", scale: 1, rotateX: 0, filter: "blur(0px) drop-shadow(0 0 16px rgba(97,95,255,.15))", letterSpacing: ".03em" }}
        onViewportEnter={() => {
          if (reduceMotion) return;
          setWordmarkFill(true);
          // Remove the animation class after its final frame so the wordmark
          // always returns to its outlined resting state, including on browsers
          // that retain the animation's last painted frame.
          window.setTimeout(() => setWordmarkFill(false), 2900);
        }}
        viewport={{ once: true, amount: .35 }}
        transition={{ duration: reduceMotion ? 0 : 1.15, ease: [.16, 1, .3, 1] }}
      >{content.word}</m.div>
      {content.labels.map((label, i) => (
        <m.span
          key={label}
          style={{ "--i": i, "--reveal-delay": `${i * 70}ms` } as CSSProperties}
          initial={reduceMotion ? false : { opacity: 0, x: 0, y: 18, rotate: 0, scale: .95, filter: "blur(8px)" }}
          whileInView={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1, filter: "blur(0px)" }}
          viewport={{ once: true, amount: .35 }}
          transition={{ type: "spring", stiffness: 92, damping: 16, mass: .8, delay: .16 + i * .1 }}
        ><i>{label}</i></m.span>
      ))}
    </section>
  );
}

const serviceCards = [
  {
    title: "Business",
    tone: "business",
    icon: "idea",
    items: ["Product strategy & roadmaps", "Digital product consulting", "Fintech & banking products", "Product-led transformation"],
  },
  {
    title: "Mentoring",
    tone: "mentoring",
    icon: "mentoring",
    items: ["One-to-one product mentoring", "Career growth & transitions", "Portfolio and case study feedback", "Team development & leadership"],
  },
  {
    title: "Product",
    tone: "product",
    icon: "product",
    items: ["Product discovery & validation", "Priorities, roadmaps & outcomes", "Product operations frameworks", "Cross-functional alignment"],
  },
  {
    title: "Design",
    tone: "design",
    icon: "design",
    items: ["UX strategy & service design", "Research-led experiences", "Design systems & governance", "End-to-end product design"],
  },
] as const;

function ServiceIcon({ kind }: { kind: (typeof serviceCards)[number]["icon"] }) {
  return (
    <span className={`service-icon service-icon--${kind}`} aria-hidden="true">
      {kind === "idea" && <svg viewBox="0 0 32 32"><path d="M11 22c0-2.4-4-4.3-4-9a9 9 0 0 1 18 0c0 4.7-4 6.6-4 9M12 25h8m-7 3h6M16 8v9m-4-5 4 2 4-2" /></svg>}
      {kind === "mentoring" && <svg viewBox="0 0 32 32"><rect x="5" y="7" width="22" height="18" rx="4"/><path d="m12 13-3 3 3 3m8-6 3 3-3 3m-3-7-2 8" /></svg>}
      {kind === "product" && <svg viewBox="0 0 32 32"><path d="M6 8v15m4-15v5m4-5v15m-4-7h4m-3-5v2m11 10 5 5m-2-11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z" /></svg>}
      {kind === "design" && <svg viewBox="0 0 32 32"><path d="m7 21 12-12a4 4 0 0 1 6 6L13 27l-6 1 1-7Zm9-8 6 6M6 8l2-2m-5 8 3-1" /></svg>}
    </span>
  );
}

function Services() {
  const reduceMotion = useReducedMotion();
  return (
    <section className="services" aria-labelledby="services-title">
      <m.h2
        id="services-title"
        initial={reduceMotion ? false : { opacity: 0, y: 30, filter: "blur(10px)", letterSpacing: ".035em" }}
        whileInView={{ opacity: 1, y: 0, filter: "blur(0px)", letterSpacing: "0em" }}
        viewport={{ once: true, amount: .7 }}
        transition={{ duration: .85, ease: [.16, 1, .3, 1] }}
      >Explore my services</m.h2>
      <div className="services-grid">
        {serviceCards.map((card, index) => (
          <m.article
            className={`service-card service-card--${card.tone}`}
            style={{ "--reveal-delay": `${index * 70}ms`, transformPerspective: 1000 } as CSSProperties}
            initial={reduceMotion ? false : "hidden"}
            whileInView={reduceMotion ? undefined : "visible"}
            variants={{
              hidden: { opacity: 0, y: 48, rotateX: index % 2 === 0 ? 9 : -9, scale: .94, filter: "blur(8px)" },
              visible: { opacity: 1, y: 0, rotateX: 0, scale: 1, filter: "blur(0px)" },
            }}
            viewport={{ once: true, amount: .3 }}
            transition={{ duration: .9, delay: index * .12, ease: [.16, 1, .3, 1] }}
            key={card.title}
          >
            <div className="service-card__chrome" aria-hidden="true"><i /><i /><i /></div>
            <div className="service-card__body">
              <div className="service-card__lead">
                <h3>{card.title}</h3>
                <m.span
                  variants={{
                    hidden: { opacity: 0, scale: .55, rotate: -35 },
                    visible: { opacity: 1, scale: 1, rotate: 0 },
                  }}
                  transition={{ type: "spring", stiffness: 190, damping: 15, delay: .22 + index * .12 }}
                ><ServiceIcon kind={card.icon} /></m.span>
              </div>
              <ul>{card.items.map((item, itemIndex) => (
                <m.li
                  key={item}
                  variants={{
                    hidden: { opacity: 0, x: 24, clipPath: "inset(0 100% 0 0)" },
                    visible: { opacity: 1, x: 0, clipPath: "inset(0 0% 0 0)" },
                  }}
                  transition={{ duration: .55, delay: .2 + index * .12 + itemIndex * .075, ease: [.22, 1, .36, 1] }}
                >{item}</m.li>
              ))}</ul>
            </div>
          </m.article>
        ))}
      </div>
    </section>
  );
}

const testimonials = [
  { name: "John Carter", avatar: "/testimonials/john.png", quote: "The team left with a clearer product direction and a shared understanding of what to build next." },
  { name: "Sophie Moore", avatar: "/testimonials/sophie.png", quote: "Customer research turned scattered feedback into decisions we could confidently move forward with." },
  { name: "Matt Cannon", avatar: "/testimonials/matt.png", quote: "Complex banking workflows became easier to understand, discuss, and use across the product." },
  { name: "Lilly Woods", avatar: "/testimonials/lilly.png", quote: "A thoughtful design system gave our teams a stronger foundation to work consistently." },
  { name: "Andy Smith", avatar: "/testimonials/andy.png", quote: "The work connected our people, tools, and customer touchpoints into one coherent experience." },
  { name: "Kathie Corl", avatar: "/testimonials/kathie.png", quote: "Clear priorities helped the team focus its time on the problems that mattered most." },
  { name: "Patrick Meyer", avatar: "/testimonials/patrick.png", quote: "Practical critique and mentorship helped us make better design decisions as a team." },
  { name: "Sandy Houston", avatar: "/testimonials/sandy.png", quote: "From the first framing session through delivery, every step felt connected and intentional." },
] as const;

function ClientImpact() {
  const reduceMotion = useReducedMotion();
  const rows = [testimonials.slice(0, 4), testimonials.slice(4)];
  return (
    <section className="client-impact" aria-labelledby="client-impact-title">
      <div className="client-impact__container">
        <m.h2
          id="client-impact-title"
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: .55 }}
          transition={{ duration: .65, ease: [.22, 1, .36, 1] }}
        >What my clients say about me</m.h2>
      </div>
      <div className="client-impact__rows" aria-label="Client testimonials">
        {rows.map((row, rowIndex) => (
          <m.div
            key={rowIndex}
            initial={reduceMotion ? false : "hidden"}
            whileInView={reduceMotion ? undefined : "visible"}
            viewport={{ once: true, amount: .22 }}
          >
            <m.div
              className={`client-impact__row client-impact__row--${rowIndex + 1}`}
              variants={{
                hidden: {
                  opacity: 0,
                  y: 22,
                  clipPath: rowIndex === 0 ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)",
                },
                visible: { opacity: 1, y: 0, clipPath: "inset(0 0% 0 0%)" },
              }}
              transition={{ duration: 1.05, delay: rowIndex * .13, ease: [.22, 1, .36, 1] }}
            >
              <div className="client-impact__track">
                {[0, 1].map((copyIndex) => (
                  <div className="client-impact__group" aria-hidden={copyIndex === 1} key={copyIndex}>
                    {row.map((card) => (
                      <article className="testimonial-card" key={card.name}>
                        <div className="testimonial-card__author">
                          <span className="testimonial-card__avatar"><Image src={card.avatar} alt="" width={40} height={40} /></span>
                          <h3>{card.name}</h3>
                        </div>
                        <p>“{card.quote}”</p>
                      </article>
                    ))}
                  </div>
                ))}
              </div>
            </m.div>
          </m.div>
        ))}
      </div>
    </section>
  );
}
function About({ content }: { content: HomeContent["bio"] }) {
  const reduceMotion = useReducedMotion();
  const sectionVariants = {
    hidden: { opacity: 0, y: 38 },
    visible: { opacity: 1, y: 0, transition: { duration: .82, ease: [.22, 1, .36, 1] as const, staggerChildren: .19 } },
  };
  const groupVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: .15, delayChildren: .08 } },
  };
  const textVariants = {
    hidden: { opacity: 0, y: 28, x: -12 },
    visible: { opacity: 1, y: 0, x: 0, transition: { duration: .72, ease: [.16, 1, .3, 1] as const } },
  };
  const portraitVariants = {
    hidden: { opacity: 0, scale: .52, rotate: -18, y: 26 },
    visible: { opacity: 1, scale: 1, rotate: 0, y: 0, transition: { type: "spring" as const, stiffness: 175, damping: 15, mass: .72 } },
  };
  const careerVariants = {
    hidden: { opacity: 0, y: 58, scale: .92, clipPath: "inset(0 0 42% 0 round 18px)" },
    visible: { opacity: 1, y: 0, scale: 1, clipPath: "inset(0 0 0% 0 round 0px)", transition: { duration: 1.05, ease: [.16, 1, .3, 1] as const } },
  };
  return (
    <m.section
      className="about"
      id="about"
      initial={reduceMotion ? false : "hidden"}
      whileInView={reduceMotion ? undefined : "visible"}
      variants={sectionVariants}
      viewport={{ once: true, amount: 0.16 }}
    >
      <m.div className="bio" variants={groupVariants}>
        <m.div className="bio-heading" variants={groupVariants}>
          <m.div className="profile-ring" variants={portraitVariants}>
            <Image src={content.profileImage} alt={content.name} width={235} height={235} sizes="150px" quality={100} unoptimized />
          </m.div>
          <m.div className="bio-titles" variants={textVariants}><h2><span className="bio-kicker">{content.kicker}</span>{" "}<span className="bio-name">{content.name}</span></h2><h3>{content.role}</h3></m.div>
        </m.div>
        <m.div className="bio-copy" variants={groupVariants}>{content.paragraphs.map((paragraph) => <m.p variants={textVariants} key={paragraph}>{paragraph}</m.p>)}</m.div>
      </m.div>
      <m.div className="career-image-wrap" variants={careerVariants}>
        <Image className="career-image" src="/assets/career.png" alt="Career highlights: 8+ years of experience, 50+ products scaled, 7+ years in fintech and banking, and 20+ collaborators" width={1216} height={367} sizes="(max-width: 1264px) calc(100vw - 48px), 1216px" quality={100} unoptimized draggable={false} />
      </m.div>
    </m.section>
  );
}

function Teaching({ content }: { content: HomeContent["teaching"] }) {
  const reduceMotion = useReducedMotion();
  const title = content.title.toLocaleLowerCase("en-US").replace(/(^|[\s.])\p{L}/gu, (letter) => letter.toLocaleUpperCase("en-US")).replace(/\bthe\b/gi, "the");
  const titleMotion = {
    hidden: { opacity: 0, y: 34, clipPath: "inset(0 0 100% 0)" },
    visible: { opacity: 1, y: 0, clipPath: "inset(0 0 0% 0)", transition: { duration: .9, ease: [.16, 1, .3, 1] as const } },
  };
  const subtitleMotion = {
    hidden: { opacity: 0, y: 22, filter: "blur(8px)" },
    visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: .85, delay: .16, ease: [.16, 1, .3, 1] as const } },
  };
  const visualMotion = {
    hidden: { opacity: 0, y: 76, scale: .84, rotateX: 16, rotateY: -6, filter: "blur(12px)", clipPath: "inset(12% 10% 12% 10% round 36px)" },
    visible: { opacity: 1, y: 0, scale: 1, rotateX: 0, rotateY: 0, filter: "blur(0px)", clipPath: "inset(0% 0% 0% 0% round 28px)", transition: { type: "spring" as const, stiffness: 78, damping: 17, mass: .9, delay: .18 } },
  };
  const sweepMotion = {
    hidden: { x: "-135%", opacity: 0 },
    visible: { x: "135%", opacity: [.0, .72, .0], transition: { duration: 1.35, delay: .62, ease: [.22, 1, .36, 1] as const } },
  };
  return (
    <m.section className="teaching" aria-labelledby="teaching-title" initial={reduceMotion ? false : "hidden"} whileInView={reduceMotion ? undefined : "visible"} viewport={{ once: true, amount: .22 }}>
      <div className="teaching-heading">
        <m.h2 id="teaching-title" className="teaching-title" variants={titleMotion}>{title}</m.h2>
        <m.p className="teaching-subtitle" variants={subtitleMotion}>{content.subtitle}</m.p>
      </div>
      <m.div className="teaching-visual" variants={visualMotion}>
        <Image className="teaching-image" src="/assets/teaching.png" alt="Teaching impact and student statistics" width={896} height={367} sizes="(max-width: 944px) calc(100vw - 48px), 896px" quality={100} unoptimized />
        <m.span className="teaching-visual__sweep" aria-hidden="true" variants={sweepMotion} />
      </m.div>
    </m.section>
  );
}

function Thoughts({ content, articles }: { content: HomeContent["thoughts"]; articles: ArticleSummary[] }) {
  const reduceMotion = useReducedMotion();
  const reveal = {
    hidden: { opacity: 0, y: 30, scale: .97 },
    visible: {
      opacity: 1, y: 0, scale: 1,
      transition: { duration: .8, ease: [.22, 1, .36, 1] as const },
    },
  };
  const teasers = articles.length ? articles : articleTeasers(content);
  const [featured, ...rest] = teasers.length >= 4 ? teasers : [{
    title: "Notes on product and design",
    description: "A collection of ideas on building products, making design decisions, and working with teams.",
    category: "Articles",
    href: "/articles",
  }, ...teasers];

  return (
    <section className="blog-section" id="thoughts" aria-labelledby="blog-title">
      <m.header
        className="blog-section__heading"
        initial={reduceMotion ? false : { opacity: 0, y: 20 }}
        whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: .35 }}
        transition={{ duration: .65, ease: [.22, 1, .36, 1] }}
      >
        <h2 id="blog-title">My blog</h2>
        <a className="button works-button" href="/articles">All Articles</a>
      </m.header>
      <m.div
        className="blog-section__featured"
        initial={reduceMotion ? false : "hidden"}
        whileInView={reduceMotion ? undefined : "visible"}
        viewport={{ once: true, amount: .2 }}
        variants={reveal}
      >
        <BlogCard article={featured} featured />
      </m.div>
      {rest.length > 0 && (
        <div className="blog-section__grid">
          {rest.slice(0, 3).map((article, index) => (
            <m.div
              className="blog-section__entry"
              key={article.href ?? article.title}
              initial={reduceMotion ? false : "hidden"}
              whileInView={reduceMotion ? undefined : "visible"}
              viewport={{ once: true, amount: .2 }}
              variants={{
                hidden: reveal.hidden,
                visible: {
                  ...reveal.visible,
                  transition: { ...reveal.visible.transition, delay: index * .1 },
                },
              }}
            >
              <BlogCard article={article} />
            </m.div>
          ))}
        </div>
      )}
    </section>
  );
}

export function Footer({ content, fromHome = true }: { content: HomeContent["footer"]; fromHome?: boolean }) {
  const reduceMotion = useReducedMotion();
  return (
    <footer className="site-footer" id="contact">
      <div className="site-footer__panel">
        <div className="site-footer__top">
          <a className="site-footer__brand" href={fromHome ? "#top" : "/#top"} aria-label="Parnaz Kazemi, home">
            <Image src="/footer/avatar.png" alt="" width={56} height={56} />
            <span>Parnaz Kazemi</span>
          </a>
          <nav className="site-footer__nav" aria-label="Footer navigation">
            <a href={fromHome ? "#top" : "/#top"}>Home</a><a href={fromHome ? "#about" : "/#about"}>About</a><a href={fromHome ? "#works" : "/projects"}>Works</a><a href={fromHome ? "#thoughts" : "/#thoughts"}>Thoughts</a><a href="#contact">Contact</a>
          </nav>
        </div>

        <m.div
          className="site-footer__center"
          initial={reduceMotion ? false : "hidden"}
          whileInView={reduceMotion ? undefined : "visible"}
          viewport={{ once: true, amount: .3 }}
        >
          <m.div
            className="site-footer__cta"
            style={{ position: "relative" }}
            variants={{
              hidden: { opacity: 0, y: 24, clipPath: "inset(5% 14% 5% 14% round 36px)" },
              visible: {
                opacity: 1,
                y: 0,
                clipPath: ["inset(5% 14% 5% 14% round 36px)", "inset(0% 0% 0% 0% round 24px)"],
                transition: { duration: .85, ease: [.22, 1, .36, 1] },
                transitionEnd: { clipPath: "none" },
              },
            }}
          >
            {!reduceMotion && (
              <span aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: "inherit", pointerEvents: "none" }}>
                <m.span
                  style={{ position: "absolute", inset: 0, background: "linear-gradient(112deg, transparent 22%, rgba(148, 127, 255, .18) 49%, transparent 76%)" }}
                  variants={{
                    hidden: { x: "-100%", opacity: 0 },
                    visible: {
                      x: "100%",
                      opacity: [0, 1, 0],
                      transition: { duration: 1.15, delay: .12, ease: [.22, 1, .36, 1] },
                    },
                  }}
                />
              </span>
            )}
            <m.div
              className="site-footer__cta-copy"
              variants={{
                hidden: { opacity: 0, y: 18 },
                visible: { opacity: 1, y: 0, transition: { duration: .6, delay: .14 } },
              }}
            >
              <h2><Image src="/footer/wave.gif" alt="" width={48} height={48} unoptimized /><span>Let’s work together!</span></h2>
              <a className="site-footer__email" href={`mailto:${content.email}`}>{content.email}</a>
            </m.div>
            <m.div
              style={{ flex: "none" }}
              variants={{
                hidden: { opacity: 0, y: 14, scale: .86 },
                visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 190, damping: 17, delay: .28 } },
              }}
            >
              <a className="site-footer__button" href={`mailto:${content.email}`}>
                <span>Contact Me</span>
                <span className="site-footer__button-icon"><Image src="/footer/arrow.svg" alt="" width={18} height={18} /></span>
              </a>
            </m.div>
          </m.div>
        </m.div>

        <div className="site-footer__divider" aria-hidden="true"><Image src="/footer/divider.svg" alt="" width={1240} height={2} /></div>
        <div className="site-footer__bottom">
          <p>Copyright © Parnaz Kazemi</p>
          <nav className="site-footer__socials" aria-label="Contact and social links">
            <a className="site-footer__social" href={content.linkedin} aria-label="LinkedIn" title="LinkedIn"><span className="site-footer__linkedin">in</span></a>
            <a className="site-footer__social" href={content.behance} aria-label="Behance" title="Behance"><Image className="site-footer__behance-icon" src="/footer/behance.svg" alt="" width={40} height={40} /></a>
            <a className="site-footer__social" href={`mailto:${content.email}`} aria-label="Email" title="Email"><span className="site-footer__mail">@</span></a>
            <a className="site-footer__social" href={content.resume} aria-label="Resume" title="Resume"><Image src="/footer/arrow.svg" alt="" width={18} height={18} /></a>
          </nav>
        </div>
      </div>
    </footer>
  );
}

export function usePortfolioTheme() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("parnaz-portfolio-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const shouldUseDark = savedTheme ? savedTheme === "dark" : prefersDark;
    document.documentElement.style.colorScheme = shouldUseDark ? "dark" : "light";
    const frame = window.requestAnimationFrame(() => setDark(shouldUseDark));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const toggleTheme = () => {
    setDark((current) => {
      const next = !current;
      window.localStorage.setItem("parnaz-portfolio-theme", next ? "dark" : "light");
      document.documentElement.style.colorScheme = next ? "dark" : "light";
      return next;
    });
  };

  return { dark, toggleTheme };
}

export default function HomeClient({ content, projects, articles }: { content: HomeContent; projects: HomepageProject[]; articles: ArticleSummary[] }) {
  useEffect(() => {
    const recovery = new URLSearchParams(window.location.hash.slice(1));
    if (recovery.get("type") !== "recovery" || !recovery.has("access_token")) return;

    const adminUrl = new URL("/admin", window.location.origin);
    adminUrl.hash = window.location.hash.slice(1);
    window.location.replace(adminUrl.toString());
  }, []);

  useAmbientAnimationVisibility();
  const { dark, toggleTheme } = usePortfolioTheme();

  return <LazyMotion features={domAnimation}><main className={dark ? "site dark" : "site"}><div className="hero-shell" id="top"><Header dark={dark} onTheme={toggleTheme} /><Hero content={content.hero} /></div><About content={content.bio} /><Teaching content={content.teaching} /><Works content={content.projects} projects={projects} /><Process content={content.process} /><Services /><ClientImpact /><Thoughts content={content.thoughts} articles={articles} /><Footer content={content.footer} /><div className="viewport-blur" aria-hidden="true" /></main></LazyMotion>;
}
