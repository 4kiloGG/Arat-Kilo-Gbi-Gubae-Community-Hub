import { startTransition, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { DEFAULT_ROLE_ROUTES, ROLES } from '../context/authRoles';
import { useAuth } from '../context/AuthContext';
import { formatEthiopianDate } from '../utils/ethiopianDate';

/**
 * Mock login page for the application shell.
 * Deliberately contains no hardcoded passwords or tokens.
 * Real credential authentication is deferred until Phase 2 backend auth exists.
 */
export default function LoginPage() {
  const { user, isAuthenticated, login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [displayName, setDisplayName] = useState('');
  const [selectedRole, setSelectedRole] = useState('member');

  const fromPath = location.state?.from?.pathname;

  const handleSubmit = (event) => {
    event.preventDefault();
    login({ displayName, role: selectedRole });
    const destination = fromPath || DEFAULT_ROLE_ROUTES[selectedRole] || '/';
    navigate(destination, { replace: true });
  };

  const handleSignOut = () => {
    startTransition(() => {
      navigate('/login', { replace: true, state: null });
      logout();
    });
  };

  return (
    <main id="main" className="container shell-auth-page">
      <section className="shell-auth-card" aria-labelledby="login-heading">
        <div className="shell-placeholder-meta">
          <span className="shell-badge">Mock Auth · Shell Preview</span>
          <span className="shell-date-pill">{formatEthiopianDate()}</span>
        </div>

        <h1 id="login-heading">Sign In to Your Account</h1>
        <p className="subtitle">Sign in to preview protected routes</p>

        <p className="shell-auth-notice">
          This shell uses an in-memory mock session only. No password or token is
          stored or verified until backend authentication is implemented.
        </p>

        {fromPath && !isAuthenticated && (
          <p className="shell-auth-redirect-note" role="status">
            Sign in required to open <code>{fromPath}</code>.
          </p>
        )}

        {isAuthenticated ? (
          <div className="shell-auth-signed-in">
            <p>
              Signed in as <strong>{user.displayName}</strong> ({user.role}).
            </p>
            <div className="shell-auth-actions">
              <Link
                to={DEFAULT_ROLE_ROUTES[user.role] || '/'}
                className="shell-btn-gold"
              >
                Open my workspace →
              </Link>
              <button
                type="button"
                className="shell-btn-outline"
                onClick={handleSignOut}
              >
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <form className="shell-auth-form" onSubmit={handleSubmit}>
            <label htmlFor="mock-display-name" className="shell-field-label">
              Display name (optional)
              <input
                id="mock-display-name"
                name="displayName"
                type="text"
                autoComplete="off"
                placeholder="e.g. Natnael"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="shell-field-input"
              />
            </label>

            <label htmlFor="mock-role-select" className="shell-field-label">
              Select role (Mock role)
              <select
                id="mock-role-select"
                name="role"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="shell-field-input"
              >
                {ROLES.map((roleOption) => (
                  <option key={roleOption.id} value={roleOption.id}>
                    {roleOption.label}
                  </option>
                ))}
              </select>
            </label>

            <button type="submit" className="shell-btn-gold shell-submit-btn">
              Continue with Mock Session
            </button>
          </form>
        )}

        <div className="shell-placeholder-actions">
          <Link to="/" className="shell-back-link">
            ← Back to Home
          </Link>
        </div>
      </section>
    </main>
  );
}
