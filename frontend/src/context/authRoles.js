/**
 * Mock role definitions used by the application shell AuthContext.
 * No passwords or tokens belong here.
 */

export const ROLES = [
  {
    id: 'member',
    label: 'Member',
    defaultRoute: '/family',
    description: 'Access the family allocation placeholder page.',
  },
  {
    id: 'hawarya',
    label: 'Hawarya',
    defaultRoute: '/dashboard/hawaryat',
    description: 'Access the Hawaryat dashboard and family page.',
  },
  {
    id: 'media_team',
    label: 'Media Team',
    defaultRoute: '/dashboard/media',
    description: 'Access the Media dashboard and family page.',
  },
];

export const DEFAULT_ROLE_ROUTES = Object.fromEntries(
  ROLES.map(({ id, defaultRoute }) => [id, defaultRoute]),
);

export const VALID_ROLE_IDS = new Set(ROLES.map(({ id }) => id));
