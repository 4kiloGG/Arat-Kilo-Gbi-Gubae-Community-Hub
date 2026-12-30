/**
 * Mock role definitions used by the application shell AuthContext.
 * No passwords or tokens belong here.
 */

export const MOCK_ROLES = [
  {
    id: 'member',
    label: 'አባል (Member)',
    defaultRoute: '/family',
    description: 'Access the family allocation placeholder page.',
  },
  {
    id: 'hawarya',
    label: 'ሐዋርያ (Hawarya)',
    defaultRoute: '/dashboard/hawaryat',
    description: 'Access the Hawaryat dashboard and family page.',
  },
  {
    id: 'media_team',
    label: 'ሚዲያ ቡድን (Media Team)',
    defaultRoute: '/dashboard/media',
    description: 'Access the Media dashboard and family page.',
  },
];

export const DEFAULT_ROLE_ROUTES = Object.fromEntries(
  MOCK_ROLES.map(({ id, defaultRoute }) => [id, defaultRoute]),
);

export const VALID_ROLE_IDS = new Set(MOCK_ROLES.map(({ id }) => id));
