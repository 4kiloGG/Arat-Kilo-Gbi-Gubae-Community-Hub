import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { VALID_ROLE_IDS } from './authRoles';

/**
 * Frontend-only mock authentication context for the application shell.
 *
 * No passwords or tokens are stored, verified, or hardcoded here.
 * Replace this provider with the `/api/v1/auth/sessions` integration
 * once Phase 2 backend authentication is implemented.
 */

const AuthContext = createContext(null);

export function AuthProvider({ children, initialUser = null }) {
  const [user, setUser] = useState(initialUser);

  const login = useCallback(({ displayName, role = 'member' } = {}) => {
    const normalizedRole = VALID_ROLE_IDS.has(role) ? role : null;
    if (!normalizedRole) {
      throw new Error(`Unsupported mock role: ${role}`);
    }

    const trimmedName = typeof displayName === 'string' ? displayName.trim() : '';
    const nextUser = {
      id: 'mock-session-user',
      displayName: trimmedName || 'Guest User',
      role: normalizedRole,
      isMock: true,
    };

    setUser(nextUser);
    return nextUser;
  }, []);

  const logout = useCallback(() => {
    setUser(null);
  }, []);

  const hasRole = useCallback(
    (allowedRoles) => {
      if (!user) return false;
      if (!allowedRoles || allowedRoles.length === 0) return true;
      return allowedRoles.includes(user.role);
    },
    [user],
  );

  const value = useMemo(
    () => ({
      user,
      role: user?.role ?? null,
      isAuthenticated: Boolean(user),
      login,
      logout,
      hasRole,
    }),
    [user, login, logout, hasRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
