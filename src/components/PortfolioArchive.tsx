"use client";

import { domAnimation, LazyMotion } from "motion/react";
import type { ReactNode } from "react";
import type { HomeContent } from "@/cms/site-content";
import { Footer, Header, usePortfolioTheme } from "@/app/HomeClient";
import styles from "./portfolio-archive.module.css";

export function PortfolioArchive({ footer, children, section }: { section: "projects" | "articles" | "about"; footer: HomeContent["footer"]; children: ReactNode }) {
  const { dark, toggleTheme } = usePortfolioTheme();
  return (
    <LazyMotion features={domAnimation}>
      <div className={dark ? "site dark" : "site"}>
        <Header dark={dark} onTheme={toggleTheme} archive={section} />
        <main className={`works ${styles.projects}`}>{children}</main>
        <div className={styles.footer}><Footer content={footer} fromHome={false} /></div>
      </div>
    </LazyMotion>
  );
}
