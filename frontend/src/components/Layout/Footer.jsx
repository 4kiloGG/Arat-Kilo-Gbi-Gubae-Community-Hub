import { Link } from 'react-router-dom';
import { getEthiopianYear } from '../../utils/ethiopianDate';

const QUICK_LINKS = [
  { path: '/', label: 'Home' },
  { path: '/about', label: 'About Us' },
  { path: '/divisions', label: 'Divisions' },
  { path: '/events', label: 'Events' },
  { path: '/gallery', label: 'Gallery' },
  { path: '/resources', label: 'Resources' },
  { path: '/bible-study', label: 'Bible Study' },
  { path: '/bahre-hasab', label: 'ባህረ ሐሳብ' },
  { path: '/volunteering', label: 'Volunteering' },
  { path: '/hymns', label: 'Hymns' },
  { path: '/contact', label: 'Contact Us' },
];

const YOUTUBE_CHANNELS = [
  {
    href: 'https://www.youtube.com/@4kilogibigubae',
    label: '4 Kilo Gibi Gubae',
  },
  {
    href: 'https://www.youtube.com/@5kilogbigubae',
    label: '5 Kilo Gibi Gubae',
  },
  {
    href: 'https://www.youtube.com/@6Kilogbigubae',
    label: '6 Kilo Gibi Gubae',
  },
  {
    href: 'https://www.youtube.com/@%E1%89%85%E1%8B%B1%E1%88%B5%E1%8C%B4%E1%8C%A5%E1%88%AE%E1%88%B5%E1%8C%8D%E1%89%A2%E1%8C%89%E1%89%A3%E1%8A%A4kidusp',
    label: 'St. Peter Gibi Gubae',
  },
];

/**
 * Shared rounded-card footer matching the provided desktop layout design,
 * keeping the logo lockup and Bahre Hasab link name while linking "Join Us Today" to `/login`.
 */
export default function Footer() {
  const ethiopianYear = getEthiopianYear();

  return (
    <footer className="site-footer">
      <div className="site-footer-shell">
        <div className="site-footer-grid">
          <div className="site-footer-col site-footer-brand-col">
            <Link to="/" className="site-footer-brand">
              <img
                src="/assets/img/logo.png"
                alt="Arat Kilo Gibi Gubae logo"
                className="site-footer-logo"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <span className="site-footer-brand-name">፬ኪሎ ግቢ ጉባኤ</span>
            </Link>
            <p className="site-footer-tagline">
              ትምህርት፣ ጸሎት፣ አገልግሎት እና ኅብረት በአንድ ቦታ።
            </p>
            <Link to="/login" className="site-footer-cta">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
              </svg>
              <span>Join Us Today</span>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          </div>

          <div className="site-footer-col">
            <h3 className="site-footer-heading">Quick Links</h3>
            <div className="site-footer-links-grid">
              {QUICK_LINKS.map(({ path, label }) => (
                <Link key={path} to={path} className="site-footer-link">
                  <span className="site-footer-arrow" aria-hidden="true">→</span>
                  <span>{label}</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="site-footer-col">
            <h3 className="site-footer-heading">Contact Us</h3>
            <a
              href="https://t.me/gubaeze4k"
              target="_blank"
              rel="noopener noreferrer"
              className="site-footer-link"
            >
              <span className="site-footer-arrow" aria-hidden="true">→</span>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
                className="site-footer-icon"
              >
                <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 0 0-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z" />
              </svg>
              <span>Telegram Channel</span>
            </a>
            <a
              href="https://maps.app.goo.gl/uQji4xtGEvLBAoFf6"
              target="_blank"
              rel="noopener noreferrer"
              className="site-footer-link"
            >
              <span className="site-footer-arrow" aria-hidden="true">→</span>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
                className="site-footer-icon"
              >
                <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" />
              </svg>
              <span>Arat Kilo, Addis Ababa</span>
            </a>
          </div>

          <div className="site-footer-col">
            <h3 className="site-footer-heading">YouTube Channels</h3>
            {YOUTUBE_CHANNELS.map(({ href, label }) => (
              <a
                key={href}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="site-footer-link"
              >
                <span className="site-footer-arrow" aria-hidden="true">→</span>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                  className="site-footer-icon"
                >
                  <path d="M21.58 7.19a2.51 2.51 0 0 0-1.77-1.77C18.25 5 12 5 12 5s-6.25 0-7.81.42a2.51 2.51 0 0 0-1.77 1.77C2 8.75 2 12 2 12s0 3.25.42 4.81a2.51 2.51 0 0 0 1.77 1.77C5.75 19 12 19 12 19s6.25 0 7.81-.42a2.51 2.51 0 0 0 1.77-1.77C22 15.25 22 12 22 12s0-3.25-.42-4.81zM10 15V9l5.2 3-5.2 3z" />
                </svg>
                <span>{label}</span>
              </a>
            ))}
          </div>
        </div>

        <div className="site-footer-bottom">
          <p>© {ethiopianYear} E.C. Arat Kilo Gibi Gubae</p>
        </div>
      </div>
    </footer>
  );
}
