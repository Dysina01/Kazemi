"use client";

import { useInView } from "motion/react";
import { useRef } from "react";
import type { ReactNode } from "react";
import styles from "./about.module.css";

export function Reveal({ children, className = "" }: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const entered = useInView(ref, { once: true, amount: "some", margin: "0px 0px -32px 0px" });
  return (
    <div
      ref={ref}
      className={`${styles.reveal} ${className}`}
      data-entered={entered ? "" : undefined}
    >
      {children}
    </div>
  );
}
