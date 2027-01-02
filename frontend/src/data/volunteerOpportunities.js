// Temporary fixtures matching VolunteerOpportunity in docs/openapi.yaml.
const volunteerOpportunities = [
  {
    id: 'vol-001',
    title: 'Prepare the Sunday community meal',
    description: 'Help prepare and serve a warm meal for members and neighbors after the Sunday gathering.',
    startsAt: '2027-01-10T08:30:00+03:00',
    location: 'Arat Kilo Gbi Gubae',
    capacity: 8,
    urgent: true,
    status: 'open',
  },
  {
    id: 'vol-002',
    title: 'Welcome team for Sunday gathering',
    description: 'Welcome visitors, help them find their way, and share information about the community.',
    startsAt: '2027-01-17T09:00:00+03:00',
    location: 'Main entrance',
    capacity: 5,
    urgent: false,
    status: 'open',
  },
  {
    id: 'vol-003',
    title: 'Sort donations for families',
    description: 'Sort and pack donated essentials for local families. A few more helping hands are needed this week.',
    startsAt: '2027-01-08T14:00:00+03:00',
    location: 'Community hall',
    capacity: 6,
    urgent: true,
    status: 'open',
  },
  {
    id: 'vol-004',
    title: 'Community garden clean-up',
    description: 'Spend an afternoon tidying the garden and preparing the beds for the new season.',
    startsAt: '2027-01-24T10:00:00+03:00',
    location: 'Church garden',
    capacity: 10,
    urgent: false,
    status: 'open',
  },
  {
    id: 'vol-005',
    title: 'Pack care kits for students',
    description: 'Assemble study and care kits to share with students in our community.',
    startsAt: '2027-01-31T11:00:00+03:00',
    location: 'Community hall',
    capacity: 12,
    urgent: false,
    status: 'open',
  },
  {
    id: 'vol-006',
    title: 'Help with neighborhood outreach',
    description: 'Join a small team checking in with neighbors and sharing helpful community resources.',
    startsAt: '2027-02-07T09:30:00+03:00',
    location: 'Meet at the main entrance',
    capacity: 6,
    urgent: true,
    status: 'open',
  },
  {
    id: 'vol-007',
    title: 'Organize the community library',
    description: 'Sort donated books and make the reading corner welcoming for everyone.',
    startsAt: '2027-02-14T13:00:00+03:00',
    location: 'Community library',
    capacity: 4,
    urgent: false,
    status: 'open',
  },
  {
    id: 'vol-008',
    title: 'Prepare supplies for the youth gathering',
    description: 'Set up activity materials and help the youth team get ready for the next gathering.',
    startsAt: '2027-02-21T08:00:00+03:00',
    location: 'Youth room',
    capacity: 5,
    urgent: false,
    status: 'open',
  },
];

export default volunteerOpportunities;

export async function getVolunteerOpportunitiesPage(page, pageSize) {
  const openOpportunities = volunteerOpportunities.filter((opportunity) => opportunity.status === 'open');
  const start = (page - 1) * pageSize;

  return {
    items: openOpportunities.slice(start, start + pageSize),
    page,
    pageSize,
    total: openOpportunities.length,
  };
}
