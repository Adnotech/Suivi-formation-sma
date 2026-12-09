import { Loader2 } from 'lucide-react';
import AuthScreen from '@/components/auth/AuthScreen';
import PasswordRecoveryScreen from '@/components/auth/PasswordRecoveryScreen';
import AuthenticatedApp from '@/components/AuthenticatedApp';
import { AuthProvider, useAuth } from '@/context/AuthContext';

function Root() {
  const { session, loading, profile, passwordRecovery } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (!session) return <AuthScreen />;
  if (passwordRecovery) return <PasswordRecoveryScreen />;

  const userName = profile?.fullName ?? session.user.email ?? '';
  return <AuthenticatedApp userName={userName} />;
}

export default function App() {
  return (
    <AuthProvider>
      <Root />
    </AuthProvider>
  );
}
