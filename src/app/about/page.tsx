import Image from "next/image";
import { Services } from "../HomeClient";
import { getHomeContent } from "@/cms/site-content";
import { PortfolioArchive } from "@/components/PortfolioArchive";
import { Reveal } from "./Reveal";
import styles from "./about.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "About — Parnaz Kazemi" };

const experience = [
  {
    name: "ISC", organization: "Informatics Services Corporation", icon: "isc",
    roles: [
      { title: "Product Design Lead", dates: "Sep 2025 – Present" },
      { title: "Product Designer", dates: "Feb 2024 – Sep 2025" },
    ],
  },
  {
    name: "Samantel", organization: "Saman Financial Group", icon: "samantel",
    roles: [{ title: "Product Manager", dates: "Mar 2024 – Mar 2025" }],
  },
  {
    name: "Sadad Information Corporation", organization: "IT Company of Bank Melli Iran", icon: "sadad",
    roles: [
      { title: "Product Designer", dates: "Feb 2023 – Jul 2024" },
      { title: "UI / UX Designer", dates: "Jun 2018 – Feb 2023" },
    ],
  },
];

const education = [
  { title: "Master of Entrepreneurship Management", institution: "University of Tehran", dates: "Sep 2023 – Present" },
  { title: "Design Product Courses", institution: "Interaction Design", dates: "Sep 2022 – Present" },
  { title: "Bachelor of Information Technology Engineering", institution: "California Arts University", dates: "Oct 2011 – Feb 2015" },
];

export default async function AboutPage() {
  const { bio, footer } = await getHomeContent();

  return (
    <PortfolioArchive footer={footer} section="about">
      <div className={styles.profile}>
        <Reveal className={styles.intro}>
          <h1>About me</h1>
          <p>{bio.paragraphs[0] || bio.role}</p>
        </Reveal>
        <Reveal className={styles.portrait} delay={.1}>
          <Image src={bio.profileImage || "/assets/profile.png"} alt={bio.name} fill sizes="(max-width: 700px) 90vw, 360px" unoptimized />
        </Reveal>
        <Reveal className={styles.career}>
          <Image src="/assets/career.png" alt="Career highlights across design, finance and collaboration" width={1216} height={367} sizes="(max-width: 700px) 90vw, 360px" unoptimized />
        </Reveal>
        <Reveal className={styles.story} delay={.1}>
          <h2>My story</h2>
          {bio.paragraphs.slice(1).map((text) => <p key={text}>{text}</p>)}
          <dl className={styles.stats}>
            <div><dt>Successful projects</dt><dd>120+</dd></div>
            <div><dt>Years of experience</dt><dd>9+</dd></div>
          </dl>
        </Reveal>
      </div>

      <section className={styles.split} aria-labelledby="resume-title">
        <Reveal>
          <Image src="/about/resume.png" alt="" width={56} height={56} />
          <h2 id="resume-title">Resume</h2>
          <p>Product and design roles across fintech, banking, and telecom.</p>
        </Reveal>
        <div className={styles.resume}>
          {experience.map(({ name, organization, icon, roles }) => (
            <Reveal key={name}>
              <div className={styles.employer}>
                <Image src={`/about/${icon}.png`} alt="" width={42} height={42} />
                <div><h3>{name}</h3><p>{organization}</p></div>
              </div>
              <ul className={styles.timeline}>
                {roles.map(({ title, dates }) => <li key={title}><strong>{title}</strong><span>{dates}</span></li>)}
              </ul>
            </Reveal>
          ))}
        </div>
      </section>

      <section className={styles.split} aria-labelledby="education-title">
        <Reveal>
          <Image src="/about/education.png" alt="" width={56} height={56} />
          <h2 id="education-title">Education</h2>
          <p>Studies in entrepreneurship, product design, and information technology.</p>
        </Reveal>
        <div className={styles.education}>
          {education.map(({ title, institution, dates }) => (
            <Reveal key={title} className={styles.degree}>
              <div><h3>{title}</h3><p>{institution}</p></div><span>{dates}</span>
            </Reveal>
          ))}
        </div>
      </section>

      <Reveal className={styles.contact}>
        <div className="site-footer__cta">
          <div className="site-footer__cta-copy">
            <h2><Image src="/footer/wave.gif" alt="" width={48} height={48} unoptimized /><span>Let’s work together!</span></h2>
            <a className="site-footer__email" href={`mailto:${footer.email}`}>{footer.email}</a>
          </div>
          <a className="site-footer__button" href={`mailto:${footer.email}`}>
            <span>Contact Me</span>
            <span className="site-footer__button-icon"><Image src="/footer/arrow.svg" alt="" width={18} height={18} /></span>
          </a>
        </div>
      </Reveal>
      <div className={styles.services}><Services /></div>
    </PortfolioArchive>
  );
}
