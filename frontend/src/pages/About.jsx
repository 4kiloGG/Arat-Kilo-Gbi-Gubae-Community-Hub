import './AboutPage.css';
import { aboutSections, socialLinks } from '../data/siteContent';

const publicLinks = [
  ...socialLinks.community,
  ...socialLinks.location,
  ...socialLinks.youtube,
];

export default function AboutPage() {
  return (
    <main id="main" className="container about-page">
      <header className="about-hero">
        <p className="about-eyebrow">፬ኪሎ ግቢ ጉባኤ</p>
        <h1>About Us</h1>
        <p className="about-intro">
          Learn about the Gibi Gubae, its history, goals, milestones, and leadership.
          Details that require approval are clearly marked while the official information is being gathered.
        </p>
      </header>

      <section className="about-sections" aria-label="About the Gibi Gubae">
        {aboutSections.map((section) => (
          <article className="about-card" key={section.id}>
            <div className="about-card-heading">
              <h2>{section.title}</h2>
              <span lang="am">{section.titleAm}</span>
            </div>
            <p>{section.message}</p>
            <span className="about-pending-badge">Awaiting approval</span>
          </article>
        ))}
      </section>

      <section className="about-social" aria-labelledby="about-social-heading">
        <div>
          <p className="about-eyebrow">Stay connected</p>
          <h2 id="about-social-heading">Community Links</h2>
          <p>Follow the community channels or find the Arat Kilo location.</p>
        </div>
        <ul>
          {publicLinks.map(({ href, label, description }) => (
            <li key={href}>
              <a href={href} target="_blank" rel="noopener noreferrer">
                <span>{label}</span>
                <span className="about-social-description">{description}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
