"use client";

import Image from "next/image";
import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import { useEffect, useState, type CSSProperties } from "react";
import type { HomeContent } from "@/cms/site-content";
import type { HomepageProject } from "@/cms/projects";
const arrowUpIcon = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAAACXBIWXMAAAPoAAAD6AG1e1JrAAAA0klEQVRIS+2TMQ6CMBSG/1c7MJioJxA33OoNuIJH8SbexCtwA7rJBp5ANhmEZzBGlwqvOBH5tjbN9zUvecBfEYZmudnu1vBAQUgUmTCYKxtoJD4RglAOrRIivMRcVHfE+Tm9/ByI3nJmZiIFvjagVXuWRJRUXmnEAOVMKKGbuI1JxqWk8jz9/DSztpBGlK/cN+IMsJ6duuTuCB3hQLsuSdf7G1AWqS3RQxuJjIlrooU48PyZB1nHe/GiDWUK9DKNaGQjIqB3s0Wb/A3W9aEaEBk3D/lgcKLtRGQ3AAAADnRFWHRTb2Z0d2FyZQBGaWdtYZ6xlmMAAAAASUVORK5CYII=";

function useScrollReveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;

    const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const element = entry.target as HTMLElement;
        element.classList.add("is-revealing");
        observer.unobserve(element);
      });
    }, { threshold: .12, rootMargin: "0px 0px -8% 0px" });

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);
}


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

function Header({ dark, onTheme, scrolled }: { dark: boolean; onTheme: () => void; scrolled: boolean }) {
  const reduceMotion = useReducedMotion();
  const hover = reduceMotion ? undefined : { y: -2 };
  const navItems = [["About", "#about"], ["Works", "#works"], ["Thoughts", "#thoughts"], ["Contact", "#contact"]];
  const transition = { duration: reduceMotion ? .01 : .22, ease: [.22, 1, .36, 1] as [number, number, number, number] };
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });

  return (
    <header
      className={`portfolio-header${scrolled ? " portfolio-header--scrolled" : ""}`}
      data-state={scrolled ? "onscroll" : "hero"}
    >
      <AnimatePresence initial={false} mode="sync">
        {scrolled ? (
          <m.div
            className="scroll-header"
            key="onscroll"
            initial={reduceMotion ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
            transition={transition}
          >
            <m.button className="scroll-header__pill scroll-header__icon" aria-label="Switch language" whileHover={hover} whileTap={reduceMotion ? undefined : { scale: .94 }}>
              <Image src="/assets/language-icon.png" alt="" width={18} height={20} />
            </m.button>

            <nav className="scroll-header__pill scroll-header__nav" aria-label="Primary navigation">
              {navItems.map(([label, href]) => (
                <m.a key={href} href={href} whileHover={hover} whileTap={reduceMotion ? undefined : { scale: .96 }}>
                  {label}
                </m.a>
              ))}
            </nav>

            <m.button className="scroll-header__pill scroll-header__icon" onClick={onTheme} aria-label="Toggle color theme" aria-pressed={dark} whileHover={hover} whileTap={reduceMotion ? undefined : { scale: .94 }}>
              <Image src="/assets/sun-icon.png" alt="" width={24} height={24} />
            </m.button>

            <m.button className="scroll-header__pill scroll-header__icon" onClick={scrollToTop} aria-label="Scroll to top" whileHover={hover} whileTap={reduceMotion ? undefined : { scale: .94 }}>
              <Image src={arrowUpIcon} alt="" width={24} height={24} unoptimized />
            </m.button>
          </m.div>
        ) : (
          <m.div
            className="hero-header"
            key="hero"
            initial={reduceMotion ? false : { opacity: 0, y: 7 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -7 }}
            transition={transition}
          >
            <m.button className="hero-header__utility" aria-label="Switch language" whileHover={hover} whileTap={reduceMotion ? undefined : { scale: .96 }}>
              <Image src="/assets/language-icon.png" alt="" width={18} height={20} />
              <span>ENG</span>
            </m.button>

            <nav className="hero-header__nav" aria-label="Primary navigation">
              {navItems.map(([label, href]) => (
                <m.a key={href} href={href} whileHover={hover} whileTap={reduceMotion ? undefined : { scale: .96 }}>
                  {label}
                </m.a>
              ))}
            </nav>

            <m.button className="hero-header__utility" onClick={onTheme} aria-label="Toggle color theme" aria-pressed={dark} whileHover={hover} whileTap={reduceMotion ? undefined : { scale: .96 }}>
              <Image src="/assets/sun-icon.png" alt="" width={20} height={20} />
              <span>{dark ? "Dark" : "Light"}</span>
            </m.button>
          </m.div>
        )}
      </AnimatePresence>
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
      <m.div className="hero-copy" initial="hidden" animate="visible" variants={{ hidden: {}, visible: { transition: { delayChildren: .28, staggerChildren: .11 } } }}>
        <m.div className="hero-title-block" variants={{ hidden: reduceMotion ? {} : { opacity: 0, y: 22 }, visible: { opacity: 1, y: 0, transition: { duration: .72, ease: [.22, 1, .36, 1] } } }}>
          <h1 id="hero-title">{content.name}</h1>
          <p>{content.tagline}</p>
        </m.div>
        <m.div className="actions" variants={{ hidden: reduceMotion ? {} : { opacity: 0, y: 14 }, visible: { opacity: 1, y: 0, transition: { duration: .6, ease: [.22, 1, .36, 1] } } }}>
          <m.a className="button primary" href="#works" {...buttonMotion}>{content.primaryCta}</m.a>
          <m.a className="button" href="#contact" {...buttonMotion}>{content.secondaryCta}</m.a>
        </m.div>
      </m.div>
    </section>
  );
}

function SectionTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return <div className="section-title"><h2>{title}</h2><p>{subtitle}</p></div>;
}

function Works({ content, projects }: { content: HomeContent["projects"]; projects: HomepageProject[] }) {
  const reduceMotion = useReducedMotion();
  return (
    <section className="works" id="works">
      <div className="works-heading" data-reveal="soft">
        <div className="works-heading-copy">
          <h2>Browse my latest work</h2>
          <p>Explore a selection of products, experiences, and systems I’ve helped shape.</p>
        </div>
        <m.a className="button works-button" href="#works" whileHover={reduceMotion ? undefined : { y: -3 }} whileTap={reduceMotion ? undefined : { scale: .98 }} transition={{ type: "spring", stiffness: 250, damping: 22 }}>All Projects</m.a>
      </div>
      <div className="project-grid">{projects.map((project, i) => (
        <m.a href={`/projects/${project.slug}`} className="project-card" data-reveal="card" style={{ "--reveal-delay": `${i * 90}ms` } as CSSProperties} key={project.id} whileHover={reduceMotion ? undefined : { y: -8 }} whileTap={reduceMotion ? undefined : { scale: .985 }} transition={{ duration: .45, ease: [.22, 1, .36, 1] }} aria-label={`Open ${project.title}`}>
          <span className={`project-cover project-art theme-${["violet", "blue", "graphite"][i % 3]}`}>
            {project.hero?.src ? <Image className="project-cover-image" src={project.hero.src} alt={project.hero.alt || project.title} fill sizes="(max-width: 800px) calc(100vw - 48px), 381px" quality={100} unoptimized /> : <><span className="project-art-grid" /><span className="project-art-orb" /><span className="project-art-panel"><i /><i /><i /></span></>}
          </span>
          <span className="project-meta"><strong>{project.title}</strong><small>{project.description || project.category}</small></span>
        </m.a>
      ))}</div>
    </section>
  );
}

function Process({ content }: { content: HomeContent["process"] }) {
  return (
    <section className="process" aria-label="Product process" data-ambient>
      <div className="outline-word">{content.word}</div>
      {content.labels.map((label, i) => (
        <m.span
          key={label}
          data-reveal="soft"
          style={{ "--i": i, "--reveal-delay": `${i * 70}ms` } as CSSProperties}
          initial={false}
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
  return (
    <section className="services" aria-labelledby="services-title">
      <h2 id="services-title" data-reveal="soft">Explore my services</h2>
      <div className="services-grid">
        {serviceCards.map((card, index) => (
          <article className={`service-card service-card--${card.tone}`} data-reveal="soft" style={{ "--reveal-delay": `${index * 70}ms` } as CSSProperties} key={card.title}>
            <div className="service-card__chrome" aria-hidden="true"><i /><i /><i /></div>
            <div className="service-card__body">
              <div className="service-card__lead"><h3>{card.title}</h3><ServiceIcon kind={card.icon} /></div>
              <ul>{card.items.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
          </article>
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
  const rows = [testimonials.slice(0, 4), testimonials.slice(4)];
  return (
    <section className="client-impact" aria-labelledby="client-impact-title">
      <div className="client-impact__container">
        <h2 id="client-impact-title" data-reveal="soft">What my clients say about me</h2>
      </div>
      <div className="client-impact__rows" aria-label="Client testimonials">
        {rows.map((row, rowIndex) => (
          <div className={`client-impact__row client-impact__row--${rowIndex + 1}`} key={rowIndex}>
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
          </div>
        ))}
      </div>
    </section>
  );
}
function About({ content }: { content: HomeContent["bio"] }) {
  const reduceMotion = useReducedMotion();
  return (
    <section className="about" id="about">
      <div className="bio">
        <div className="bio-heading" data-reveal="soft">
          <m.div className="profile-ring" whileHover={reduceMotion ? undefined : { y: -5, rotate: -2, scale: 1.025 }} transition={{ type: "spring", stiffness: 220, damping: 20 }}>
            <Image src={content.profileImage} alt={content.name} width={235} height={235} sizes="150px" quality={100} unoptimized />
          </m.div>
          <div className="bio-titles"><h2><span className="bio-kicker">{content.kicker}</span>{" "}<span className="bio-name">{content.name}</span></h2><h3>{content.role}</h3></div>
        </div>
        <div className="bio-copy">{content.paragraphs.map((paragraph, index) => <p data-reveal="soft" style={{ "--reveal-delay": `${index * 80}ms` } as CSSProperties} key={paragraph}>{paragraph}</p>)}</div>
      </div>
      <div className="career-image-wrap" data-reveal="scale">
        <Image className="career-image" src="/assets/career.png" alt="Career highlights: 8+ years of experience, 50+ products scaled, 7+ years in fintech and banking, and 20+ collaborators" width={1216} height={367} sizes="(max-width: 1264px) calc(100vw - 48px), 1216px" quality={100} unoptimized draggable={false} />
      </div>
    </section>
  );
}

function Teaching({ content }: { content: HomeContent["teaching"] }) {
  const title = content.title.toLocaleLowerCase("en-US").replace(/(^|[\s.])\p{L}/gu, (letter) => letter.toLocaleUpperCase("en-US")).replace(/\bthe\b/gi, "the");
  return <section className="teaching"><div data-reveal="soft"><SectionTitle title={title} subtitle={content.subtitle} /></div><Image className="teaching-image" data-reveal="scale" src="/assets/teaching.png" alt="Teaching impact and student statistics" width={896} height={367} sizes="(max-width: 944px) calc(100vw - 48px), 896px" quality={100} unoptimized /></section>;
}

function Thoughts({ content }: { content: HomeContent["thoughts"] }) {
  return <section className="thoughts" id="thoughts"><div data-reveal="soft"><SectionTitle title={content.title} subtitle={content.subtitle} /></div><div>{content.items.map((item, i) => <m.a href={item.href || "#"} data-reveal="soft" style={{ "--reveal-delay": `${i * 80}ms` } as CSSProperties} key={item.title} whileHover={{ scale: 1.015 }}><small>{item.meta}</small><h3>{item.title}</h3><p>{item.description}</p></m.a>)}</div></section>;
}

function Footer({ content }: { content: HomeContent["footer"] }) {
  return (
    <footer className="site-footer" id="contact" data-reveal="soft">
      <div className="site-footer__panel">
        <div className="site-footer__top">
          <a className="site-footer__brand" href="#top" aria-label="Parnaz Kazemi, home">
            <Image src="/footer/avatar.png" alt="" width={56} height={56} />
            <span>Parnaz Kazemi</span>
          </a>
          <nav className="site-footer__nav" aria-label="Footer navigation">
            <a href="#top">Home</a><a href="#about">About</a><a href="#works">Works</a><a href="#thoughts">Thoughts</a><a href="#contact">Contact</a>
          </nav>
        </div>

        <div className="site-footer__center">
          <div className="site-footer__cta">
            <div className="site-footer__cta-copy">
              <h2><Image src="/footer/wave.gif" alt="" width={48} height={48} unoptimized /><span>Let’s work together!</span></h2>
              <a className="site-footer__email" href={`mailto:${content.email}`}>{content.email}</a>
            </div>
            <a className="site-footer__button" href={`mailto:${content.email}`}>
              <span>Contact Me</span>
              <span className="site-footer__button-icon"><Image src="/footer/arrow.svg" alt="" width={18} height={18} /></span>
            </a>
          </div>
        </div>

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

export default function HomeClient({ content, projects }: { content: HomeContent; projects: HomepageProject[] }) {
  useEffect(() => {
    const recovery = new URLSearchParams(window.location.hash.slice(1));
    if (recovery.get("type") !== "recovery" || !recovery.has("access_token")) return;

    const adminUrl = new URL("/admin", window.location.origin);
    adminUrl.hash = window.location.hash.slice(1);
    window.location.replace(adminUrl.toString());
  }, []);

  useScrollReveal();
  useAmbientAnimationVisibility();
  const [dark, setDark] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let frame = 0;
    let previous = window.scrollY > 80;

    frame = window.requestAnimationFrame(() => {
      setScrolled(previous);
      frame = 0;
    });

    const updateHeader = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        const next = window.scrollY > 80;
        if (next !== previous) {
          previous = next;
          setScrolled(next);
        }
        frame = 0;
      });
    };

    window.addEventListener("scroll", updateHeader, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateHeader);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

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

  return <LazyMotion features={domAnimation}><main className={dark ? "site dark" : "site"}><div className="hero-shell" id="top"><Header dark={dark} onTheme={toggleTheme} scrolled={scrolled} /><Hero content={content.hero} /></div><About content={content.bio} /><Teaching content={content.teaching} /><Works content={content.projects} projects={projects} /><Process content={content.process} /><Services /><ClientImpact /><Thoughts content={content.thoughts} /><Footer content={content.footer} /><div className="viewport-blur" aria-hidden="true" /></main></LazyMotion>;
}
