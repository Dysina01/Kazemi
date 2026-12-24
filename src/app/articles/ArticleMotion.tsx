"use client";

import { m, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import styles from "./articles.module.css";

const ease = [.22, 1, .36, 1] as const;

export function ArticleHeading() {
  const reduced = useReducedMotion();
  return (
    <m.div
      className={`works-heading ${styles.heading}`}
      initial={reduced ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : .65, ease }}
    >
      <h1>My Articles</h1>
    </m.div>
  );
}

export function ArticleEntrance({ children, index }: { children: ReactNode; index: number }) {
  const reduced = useReducedMotion();
  return (
    <m.li
      className={styles.entrance}
      initial={reduced ? false : "hidden"}
      whileInView="visible"
      viewport={{ once: true, amount: .16 }}
      variants={{
        hidden: { opacity: 0, y: 24 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: reduced ? 0 : .72, delay: reduced ? 0 : Math.min(index, 2) * .09, ease },
        },
      }}
    >
      {children}
    </m.li>
  );
}

export function ArticleCover({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <m.div
      className={styles.cover}
      variants={reduced ? undefined : {
        hidden: { clipPath: "inset(5% 5% 5% 5% round 24px)" },
        visible: {
          clipPath: "inset(0% 0% 0% 0% round 24px)",
          transition: { duration: .8, ease },
          transitionEnd: { clipPath: "none" },
        },
      }}
    >
      {children}
    </m.div>
  );
}
