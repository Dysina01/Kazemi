import Image from "next/image";
import ProjectBody from "./ProjectBody";
import ProjectImage from "./ProjectImage";
import type {
  ProjectBeforeAfterSection,
  ProjectContentSection,
  ProjectCodeSection,
  ProjectColumnsSection,
  ProjectGallerySection,
  ProjectMetricsSection,
  ProjectQuoteSection,
  ProjectSection,
} from "@/sanity/types";

function SectionHeading({ section }: { section: { label?: string; heading?: string } }) {
  if (!section.label && !section.heading) return null;
  return <header className="case-section__header">
    {section.label ? <span>{section.label}</span> : null}
    {section.heading ? <h2>{section.heading}</h2> : null}
  </header>;
}

function ContentSection({ section }: { section: ProjectContentSection }) {
  return (
    <section className="case-section case-preview-target" id={section.id} data-project-section-key={section._key}>
      <SectionHeading section={section} />
      <ProjectBody value={section.body} />
      {section.media ? <ProjectImage asset={section.media} className="case-section__media" /> : null}
    </section>
  );
}

function GallerySection({ section }: { section: ProjectGallerySection }) {
  return (
    <section className="case-gallery case-preview-target" id={section.id} aria-label={section.heading || section.label || "Project gallery"} data-project-section-key={section._key}>
      {section.label || section.heading ? <div className="case-gallery__header"><SectionHeading section={section} /></div> : null}
      {section.items.map((item) => (
        <figure className={`case-gallery__item case-gallery__item--${item.size}`} key={item._key}>
          <Image
            src={item.src}
            alt={item.alt}
            width={item.width}
            height={item.height}
            sizes={item.size === "wide" ? "(max-width: 700px) calc(100vw - 48px), 595px" : "(max-width: 700px) calc(100vw - 48px), 290px"}
          />
          {item.title || item.description ? (
            <figcaption>
              {item.title ? <strong>{item.title}</strong> : null}
              {item.description ? <span>{item.description}</span> : null}
            </figcaption>
          ) : null}
        </figure>
      ))}
    </section>
  );
}

function MetricsSection({ section }: { section: ProjectMetricsSection }) {
  return (
    <section className="case-section case-preview-target" id={section.id} data-project-section-key={section._key}>
      <SectionHeading section={section} />
      <div className="case-metrics">
        {section.items.map((item) => (
          <div key={item._key}>
            <strong>{item.value}</strong>
            <span>{item.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function QuoteSection({ section }: { section: ProjectQuoteSection }) {
  return (
    <section className="case-quote-section case-preview-target" id={section.id} data-project-section-key={section._key}>
      <SectionHeading section={section} />
      <blockquote className="case-quote">
        <p>{section.quote}</p>
        {section.attribution ? <cite>{section.attribution}</cite> : null}
      </blockquote>
    </section>
  );
}

function BeforeAfterSection({ section }: { section: ProjectBeforeAfterSection }) {
  return (
    <section className="case-section case-preview-target" id={section.id} data-project-section-key={section._key}>
      <SectionHeading section={section} />
      <div className="case-before-after">
        {section.before.src ? <ProjectImage asset={section.before} /> : null}
        {section.after.src ? <ProjectImage asset={section.after} /> : null}
      </div>
    </section>
  );
}

function ColumnsSection({ section }: { section: ProjectColumnsSection }) {
  return <section className="case-section case-preview-target" id={section.id} data-project-section-key={section._key}>
    <SectionHeading section={section} />
    <div className="case-columns">{section.columns.map((column, index) => <div key={index}>
      {column.title ? <h3>{column.title}</h3> : null}
      <ProjectBody value={column.body.split(/\n\s*\n/).filter(Boolean)} />
    </div>)}</div>
  </section>;
}

function CodeSection({ section }: { section: ProjectCodeSection }) {
  return <section className="case-section case-preview-target" id={section.id} data-project-section-key={section._key}>
    <SectionHeading section={section} />
    <pre className="case-code"><code>{section.code}</code></pre>
  </section>;
}

export default function ProjectSections({ sections }: { sections: ProjectSection[] }) {
  return sections.filter((section) => !section.hidden).map((section) => {
    switch (section._type) {
      case "contentSection":
        return <ContentSection key={section._key} section={section} />;
      case "gallerySection":
        return <GallerySection key={section._key} section={section} />;
      case "metricsSection":
        return <MetricsSection key={section._key} section={section} />;
      case "quoteSection":
        return <QuoteSection key={section._key} section={section} />;
      case "beforeAfterSection":
        return <BeforeAfterSection key={section._key} section={section} />;
      case "columnsSection":
        return <ColumnsSection key={section._key} section={section} />;
      case "codeSection":
        return <CodeSection key={section._key} section={section} />;
      case "dividerSection":
        return <hr className="case-divider case-preview-target" data-project-section-key={section._key} key={section._key} />;
    }
  });
}
