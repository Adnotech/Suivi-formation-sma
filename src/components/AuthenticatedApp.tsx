import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import AppShell, { type AppTab } from '@/components/layout/AppShell';
import { useAuth } from '@/context/AuthContext';
import DashboardPage from '@/components/dashboard/DashboardPage';
import SessionsPage from '@/components/sessions/SessionsPage';
import TrainingsPage from '@/components/trainings/TrainingsPage';
import { useTrainingData } from '@/hooks/useTrainingData';
import { primaryButtonClass } from '@/components/ui/styles';
import { toSessionViews } from '@/lib/sessionView';

type AuthenticatedAppProps = {
  userName: string;
};

export default function AuthenticatedApp({ userName }: AuthenticatedAppProps) {
  const [tab, setTab] = useState<AppTab>('dashboard');
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';
  const { status, trainings, sessions, reload } = useTrainingData();
  const sessionViews = useMemo(() => toSessionViews(sessions, trainings), [sessions, trainings]);

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-sm text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-600" />
          <p className="mt-4 font-semibold text-slate-900">Impossible de charger vos données</p>
          <p className="mt-1 text-sm text-slate-500">Vérifiez votre connexion puis réessayez.</p>
          <button type="button" onClick={() => void reload()} className={`${primaryButtonClass} mt-6`}>
            <RefreshCw className="h-4 w-4" />
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <AppShell tab={tab} onTabChange={setTab} userName={userName}>
      {tab === 'dashboard' && (
        <DashboardPage sessions={sessionViews} trainings={trainings} onChanged={() => void reload()} />
      )}
      {tab === 'sessions' && (
        <SessionsPage
          sessions={sessionViews}
          trainings={trainings}
          animateurName={userName}
          onChanged={() => void reload()}
        />
      )}
      {tab === 'trainings' && (
        <TrainingsPage
          trainings={trainings}
          isAdmin={isAdmin}
          onChanged={() => void reload()}
        />
      )}
    </AppShell>
  );
}
