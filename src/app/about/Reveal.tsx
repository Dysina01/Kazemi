"use client";

import { m, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import styles from "./about.module.css";

export function Reveal({ children, className = "", delay = 0 }: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduced = useReducedMotion();
  return (
    <m.div
      className={`${styles.reveal} ${className}`}
      initial={reduced ? false : { opacity: 0, y: 22 }}
      whileInView={reduced ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: .16 }}
      transition={{ duration: .7, delay, ease: [.22, 1, .36, 1] }}
    >
      {children}
    </m.div>
  );
}
