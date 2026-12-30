import PlaceholderPage from '../components/PlaceholderPage';
import { useAuth } from '../context/AuthContext';

export default function HawaryatDashboardPage() {
  const { role } = useAuth();

  return (
    <PlaceholderPage
      title="የሐዋርያት ዳሽቦርድ"
      subtitle="Hawaryat Dashboard"
      badge="Protected · Hawarya Role"
      isProtected
      roleLabel={role}
      description="This protected placeholder dashboard is reserved for the hawarya role. Attendance tracking, family assignment, and reminder workflows remain frozen pending Phase 2 sign-off."
    />
  );
}
