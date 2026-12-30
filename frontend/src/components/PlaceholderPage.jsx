import { Link } from 'react-router-dom';

/**
 * Reusable placeholder view for shell routes developed independently later.
 */
export default function PlaceholderPage({
  title,
  subtitle,
  description,
  badge = 'Coming Soon',
  isProtected = false,
  roleLabel,
  children,
}) {
  return (
    <main id="main" className="container shell-placeholder-page">
      <section className="shell-placeholder-card">
        <div className="shell-placeholder-meta">
          <span className={`shell-badge ${isProtected ? 'shell-badge-protected' : ''}`}>
            {badge}
          </span>
        </div>

        <h1>{title}</h1>
        {subtitle && <p className="subtitle">{subtitle}</p>}

        {description && <p className="shell-placeholder-description">{description}</p>}

        {roleLabel && (
          <p className="shell-role-note">
            Active mock role: <strong>{roleLabel}</strong>
          </p>
        )}

        {children}

        <div className="shell-placeholder-actions">
          <Link to="/" className="shell-btn-gold">
            ← ወደ ዋና ገጽ (Back to Home)
          </Link>
        </div>
      </section>
    </main>
  );
}
