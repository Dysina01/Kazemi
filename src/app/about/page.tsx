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
      { title: "Product Design Lead", dates: "Sep 2025 – Present", detail: "Leads product design at Informatics Services Corporation, focusing on digital products in banking and financial services." },
      { title: "Product Designer", dates: "Feb 2024 – Sep 2025", detail: "Designed digital products for Informatics Services Corporation before moving into a product design lead role." },
    ],
  },
  {
    name: "Samantel", organization: "Saman Financial Group", icon: "samantel",
    roles: [{ title: "Product Manager", dates: "Mar 2024 – Mar 2025", detail: "Worked in product management at Samantel, a telecom company within Saman Financial Group." }],
  },
  {
    name: "Sadad Information Corporation", organization: "IT Company of Bank Melli Iran", icon: "sadad",
    roles: [
      { title: "Product Designer", dates: "Feb 2023 – Jul 2024", detail: "Worked as a product designer at Sadad, the technology company of Bank Melli Iran." },
      { title: "UI / UX Designer", dates: "Jun 2018 – Feb 2023", detail: "Designed user experiences and interfaces at Sadad before moving into a product design role." },
    ],
  },
];

const education = [
  { title: "Master of Entrepreneurship Management", institution: "University of Tehran", dates: "Sep 2023 – Present" },
  { title: "Design Product Courses", institution: "Interaction Design", dates: "Sep 2022 – Present" },
  { title: "Bachelor of Information Technology Engineering", institution: "California Arts University", dates: "Oct 2011 – Feb 2015" },
];

function ProfileArtwork() {
  return <div className={styles.artwork} aria-hidden="true"><i /><i /><i /><i /></div>;
}

export default async function AboutPage() {
  const { bio, footer } = await getHomeContent();

  return (
    <PortfolioArchive footer={footer} section="about">
      <div className={styles.profile}>
        <Reveal className={styles.intro}>
          <h1><span>About me</span></h1>
          <p>{bio.paragraphs[0] || bio.role}</p>
        </Reveal>
        <Reveal className={styles.portrait}><ProfileArtwork /></Reveal>
        <Reveal className={styles.career}><ProfileArtwork /></Reveal>
        <Reveal className={styles.story}>
          <h2><span>My story</span></h2>
          <p>{bio.paragraphs[2] || bio.paragraphs[1] || bio.role}</p>
          <dl className={styles.stats}>
            <div><dt>Successful projects</dt><dd>120+</dd></div>
            <div><dt>Years of experience</dt><dd>9+</dd></div>
          </dl>
        </Reveal>
      </div>

      <section className={`${styles.split} ${styles.resumeSection}`} aria-labelledby="resume-title">
        <div className={styles.resumeHeading}>
          <Reveal>
            <Image src="/about/resume.png" alt="" width={60} height={60} />
            <h2 id="resume-title"><span>Resume</span></h2>
            <p>Product and design roles across fintech, banking, and telecom.</p>
          </Reveal>
        </div>
        <div className={styles.resume}>
          {experience.map(({ name, organization, icon, roles }) => (
            <Reveal key={name} className={styles.positionGroup}>
              <div className={styles.companyLogo}>
                <Image src={`/about/${icon}.png`} alt="" width={36} height={36} />
              </div>
              <div className={styles.employer}>
                <h3>{name}</h3>
                <p>{organization}</p>
              </div>
              <ul className={styles.timeline}>
                {roles.map(({ title, dates, detail }) => (
                  <li key={title}>
                    <div className={styles.roleHeading}><strong>{title}</strong><span>{dates}</span></div>
                    <p>{detail}</p>
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </section>

      <section className={styles.split} aria-labelledby="education-title">
        <Reveal className={styles.educationHeading}>
          <Image src="/about/education.png" alt="" width={56} height={56} />
          <h2 id="education-title"><span>Education</span></h2>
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
