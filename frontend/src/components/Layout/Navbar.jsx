import { Link, useLocation, useNavigate } from 'react-router-dom';
import { startTransition, useEffect, useId, useRef, useState } from 'react';
import { DEFAULT_ROLE_ROUTES } from '../../context/authRoles';
import { useAuth } from '../../context/AuthContext';

const PUBLIC_NAV_ITEMS = [
  { path: '/', label: 'Home' },
  { path: '/about', label: 'About Us' },
  { path: '/divisions', label: 'Divisions' },
  { path: '/bahre-hasab', label: 'ባህረ ሐሳብ' },
  { path: '/events', label: 'Events' },
  { path: '/gallery', label: 'Gallery' },
  { path: '/resources', label: 'Resources' },
  { path: '/bible-study', label: 'Bible Study' },
  { path: '/volunteering', label: 'Volunteering' },
  { path: '/hymns', label: 'Hymns' },
  { path: '/contact', label: 'Contact Us' },
];

/**
 * Shared application header matching `frontend/ui design/editable_html/፬ኪሎ ግቢ ጉባኤ — Website UI.html`.
 * Renders the circular logo, brand title, login/account control, and gold-bordered
 * dropdown menu usable on desktop and 360px mobile viewports without overflow.
 */
export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef(null);
  const menuButtonRef = useRef(null);
  const menuId = useId();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && menuOpen) {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const handleToggle = () => {
    setMenuOpen((prev) => !prev);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(50);
    }
  };

  const handleLogout = () => {
    setMenuOpen(false);
    startTransition(() => {
      navigate('/login', { replace: true, state: null });
      logout();
    });
  };

  const protectedLink = isAuthenticated
    ? {
        path: DEFAULT_ROLE_ROUTES[user.role] || '/family',
        label:
          user.role === 'hawarya'
            ? 'Hawaryat Dashboard'
            : user.role === 'media_team'
              ? 'Media Dashboard'
              : 'Family',
      }
    : null;

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link to="/" className="site-brand" onClick={() => setMenuOpen(false)}>
          <img
            src="/assets/img/logo.png"
            alt="Arat Kilo Gibi Gubae logo"
            className="site-logo"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <span className="site-brand-name">፬ኪሎ ግቢ ጉባኤ</span>
        </Link>

        {/* Desktop inline navigation */}
        <nav aria-label="Desktop navigation" className="site-desktop-nav">
          {PUBLIC_NAV_ITEMS.map(({ path, label }) => {
            const isActive = location.pathname === path;
            return (
              <Link
                key={path}
                to={path}
                className={`site-desktop-link ${isActive ? 'is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="site-header-actions">
          {isAuthenticated ? (
            <>
              <Link
                to={protectedLink.path}
                className="site-account-link"
                onClick={() => setMenuOpen(false)}
              >
                {user.displayName}
              </Link>
              <button
                type="button"
                className="site-login-btn site-logout-btn"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="site-login-btn"
              onClick={() => setMenuOpen(false)}
            >
              Login
            </Link>
          )}

          {/* Mobile / tablet (including 360px) hamburger menu */}
          <div className="site-menu-wrap" ref={menuContainerRef}>
            <button
              ref={menuButtonRef}
              type="button"
              className={`site-menu-btn ${menuOpen ? 'is-open' : ''}`}
              aria-label="Main menu"
              aria-expanded={menuOpen}
              aria-controls={menuId}
              onClick={handleToggle}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                {menuOpen ? (
                  <path d="M6 6l12 12M18 6L6 18" />
                ) : (
                  <path d="M3 6h18M3 12h18M3 18h18" />
                )}
              </svg>
            </button>

            <nav
              id={menuId}
              aria-label="Main menu"
              className={`site-menu-dropdown ${menuOpen ? 'is-open' : ''}`}
              hidden={!menuOpen}
            >
              {PUBLIC_NAV_ITEMS.map(({ path, label }) => {
                const isActive = location.pathname === path;
                return (
                  <Link
                    key={path}
                    to={path}
                    className={`site-menu-link ${isActive ? 'is-active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setMenuOpen(false)}
                  >
                    {label}
                  </Link>
                );
              })}

              {isAuthenticated && (
                <>
                  <div className="site-menu-divider" aria-hidden="true" />
                  <Link
                    to="/family"
                    className={`site-menu-link ${location.pathname === '/family' ? 'is-active' : ''}`}
                    aria-current={location.pathname === '/family' ? 'page' : undefined}
                    onClick={() => setMenuOpen(false)}
                  >
                    Family
                  </Link>
                  {user.role === 'hawarya' && (
                    <Link
                      to="/dashboard/hawaryat"
                      className={`site-menu-link ${location.pathname === '/dashboard/hawaryat' ? 'is-active' : ''}`}
                      aria-current={location.pathname === '/dashboard/hawaryat' ? 'page' : undefined}
                      onClick={() => setMenuOpen(false)}
                    >
                      Hawaryat Dashboard
                    </Link>
                  )}
                  {user.role === 'media_team' && (
                    <Link
                      to="/dashboard/media"
                      className={`site-menu-link ${location.pathname === '/dashboard/media' ? 'is-active' : ''}`}
                      aria-current={location.pathname === '/dashboard/media' ? 'page' : undefined}
                      onClick={() => setMenuOpen(false)}
                    >
                      Media Dashboard
                    </Link>
                  )}
                </>
              )}
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
