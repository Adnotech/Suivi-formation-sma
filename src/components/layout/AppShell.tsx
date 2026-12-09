import { BookOpen, CalendarDays, LayoutDashboard, LogOut, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAuth } from '@/context/AuthContext';
import OfflineBanner from '@/components/OfflineBanner';

export type AppTab = 'dashboard' | 'sessions' | 'trainings';

const TABS: { id: AppTab; label: string; icon: LucideIcon }[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'sessions', label: 'Formations réalisées', icon: CalendarDays },
  { id: 'trainings', label: 'Thématiques', icon: BookOpen },
];

type AppShellProps = {
  tab: AppTab;
  onTabChange: (tab: AppTab) => void;
  userName: string;
  children: ReactNode;
};

export default function AppShell({ tab, onTabChange, userName, children }: AppShellProps) {
  const { signOut } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <OfflineBanner />
      <div className="flex min-h-screen">
        {/* Sidebar — narrow rail on mobile, full on desktop */}
        <aside className="sticky top-0 z-30 flex h-screen shrink-0 flex-col border-r border-emerald-950/30 bg-[#166534] text-white">
          {/* Logo + name (desktop only for name) */}
          <div className="flex items-center gap-3 px-3 py-4 sm:px-5 sm:py-6">
            <img
              src="/LOGO_SUIVI_FORMATION_SMA.png"
              alt="Logo Suivi Formation SMA"
              className="h-8 w-8 shrink-0 rounded-lg object-cover sm:h-11 sm:w-11 sm:rounded-xl"
            />
            <div className="hidden min-w-0 leading-tight sm:block">
              <p className="truncate text-sm font-bold tracking-tight">SUIVI FORMATION</p>
              <p className="truncate text-sm font-bold tracking-tight">SMA</p>
              <p className="mt-0.5 truncate text-xs text-white/70">{userName}</p>
            </div>
          </div>

          {/* Nav: icon rail on mobile, full labels on desktop */}
          <nav className="mt-1 flex flex-1 flex-col gap-1 px-2 sm:mt-2 sm:px-3">
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onTabChange(id)}
                  aria-current={active ? 'page' : undefined}
                  title={label}
                  className={`relative flex items-center justify-center gap-2 rounded-lg px-2 py-2.5 text-[10px] font-semibold leading-tight transition sm:justify-start sm:rounded-xl sm:px-3 sm:py-3 sm:text-sm ${
                    active
                      ? 'bg-white/25 text-white shadow-sm'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span className="hidden truncate sm:inline">{label}</span>
                  {active && (
                    <span className="absolute inset-y-2 left-0 hidden w-1 rounded-full bg-white sm:block" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Sign out */}
          <div className="px-2 pb-3 sm:px-3 sm:pb-5">
            <button
              type="button"
              onClick={() => void signOut()}
              aria-label="Se déconnecter"
              title="Se déconnecter"
              className="flex w-full items-center justify-center gap-2 rounded-lg px-2 py-2.5 text-[10px] font-medium text-white/80 transition hover:bg-white/10 hover:text-white sm:justify-start sm:rounded-xl sm:px-3 sm:py-3 sm:text-sm"
            >
              <LogOut className="h-5 w-5 shrink-0" />
              <span className="hidden sm:inline">Se déconnecter</span>
            </button>
          </div>
        </aside>

        {/* Main content */}
        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-3 py-4 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
