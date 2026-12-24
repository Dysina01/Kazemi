"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { ArticleReaderEntry } from "@/cms/articles";
import styles from "./articles.module.css";

const formatDate = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
});

export function ArticleReader({ article, children }: { article: ArticleReaderEntry; children: ReactNode }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [active, setActive] = useState(false);
  const [closing, setClosing] = useState(false);
  const paragraphs = article.body?.trim().split(/\r?\n\s*\r?\n/) ?? [];
  const date = article.date ? new Date(article.date) : null;
  const minutes = article.body?.trim() ? Math.max(1, Math.ceil(article.body.trim().split(/\s+/).length / 220)) : null;

  useEffect(() => {
    if (active && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [active]);

  function finishClose() {
    dialog.current?.close();
    setActive(false);
    setClosing(false);
    trigger.current?.focus({ preventScroll: true });
  }

  function dismiss() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) finishClose();
    else setClosing(true);
  }

  return (
    <>
      <div className={styles.card}>
        {children}
        <button ref={trigger} type="button" className={styles.openArticle}
          aria-label={`Open ${article.title}`} aria-haspopup="dialog" onClick={() => setActive(true)} />
      </div>
      {active && (
        <dialog
          ref={dialog}
          className={`${styles.reader} ${article.cover ? styles.withCover : ""}`}
          aria-labelledby={titleId}
          data-closing={closing || undefined}
          onCancel={(event) => { event.preventDefault(); dismiss(); }}
          onClick={(event) => { if (event.target === event.currentTarget) dismiss(); }}
          onAnimationEnd={(event) => { if (event.target === event.currentTarget && closing) finishClose(); }}
        >
          <button className={styles.closeReader} type="button" aria-label="Close article" onClick={dismiss} autoFocus>
            <span aria-hidden="true">×</span>
          </button>
          <div className={styles.readerLayout}>
            <div className={styles.readerCopy}>
              <p className={styles.readerMeta}>
                <span>{article.category || "Article"}</span>
                {minutes && <span>{minutes} min read</span>}
                {date && !Number.isNaN(date.getTime()) && <time dateTime={article.date}>{formatDate.format(date)}</time>}
              </p>
              <h2 id={titleId} dir="auto">{article.title}</h2>
              {article.description && <p className={styles.readerSummary} dir="auto">{article.description}</p>}
              {paragraphs.map((paragraph, index) => <p className={styles.readerParagraph} dir="auto" key={index}>{paragraph}</p>)}
              {!paragraphs.length && <p className={styles.readerNote}>Article preview</p>}
            </div>
            {article.cover && <div className={styles.readerMedia}>
              <Image src={article.cover} alt="" width={640} height={640} sizes="(max-width: 700px) 90vw, 500px" unoptimized />
            </div>}
          </div>
        </dialog>
      )}
    </>
  );
}
