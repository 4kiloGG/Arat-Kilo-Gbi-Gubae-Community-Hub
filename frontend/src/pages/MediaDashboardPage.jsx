import PlaceholderPage from '../components/PlaceholderPage';
import { useAuth } from '../context/AuthContext';

export default function MediaDashboardPage() {
  const { role } = useAuth();

  return (
    <PlaceholderPage
      title="የሚዲያ ዳሽቦርድ"
      subtitle="Media Dashboard"
      badge="Protected · Media Team Role"
      isProtected
      roleLabel={role}
      description="This protected placeholder dashboard is reserved for the media team role. Media upload and publishing workflows remain frozen pending storage policy and Phase 2 auth sign-off."
    />
  );
}
