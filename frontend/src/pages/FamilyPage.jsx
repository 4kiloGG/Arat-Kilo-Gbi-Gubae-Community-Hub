import PlaceholderPage from '../components/PlaceholderPage';
import { useAuth } from '../context/AuthContext';

export default function FamilyPage() {
  const { role } = useAuth();

  return (
    <PlaceholderPage
      title="ቤተሰብ ምደባ"
      subtitle="Family Allocation"
      badge="Protected · Mock Session"
      isProtected
      roleLabel={role}
      description="This protected placeholder page will display a member's family allocation and permitted contacts once Phase 2 privacy rules and backend authentication are approved."
    />
  );
}
