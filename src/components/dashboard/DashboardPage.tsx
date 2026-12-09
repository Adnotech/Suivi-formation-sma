import { Banknote, CheckCircle2, Clock, Hourglass, Plus } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import HoursChart3D from '@/components/dashboard/HoursChart3D';
import MonthlyActivityTable from '@/components/dashboard/MonthlyActivityTable';
import MonthlyAmountChart from '@/components/dashboard/MonthlyAmountChart';
import SessionFormModal from '@/components/sessions/SessionFormModal';
import { cardClass, primaryButtonClass } from '@/components/ui/styles';
import { buildYear, listYears } from '@/lib/dashboard';
import { formatDa, formatHours } from '@/lib/format';
import type { SessionView, Training } from '@/types';

type DashboardPageProps = {
  sessions: SessionView[];
  trainings: Training[];
  onChanged: () => void;
};

function StatCard({ label, value, icon, tone }: { label: string; value: string; icon: ReactNode; tone: string }) {
  return (
    <div className={`${cardClass} flex flex-col items-start gap-2.5 p-3.5 transition sm:flex-row sm:items-center sm:gap-4 sm:p-5 hover:-translate-y-0.5 hover:shadow-md`}>
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 ${tone}`}>{icon}</div>
      <div className="min-w-0">
        <p className="text-sm text-slate-500">{label}</p>
        <p className="w-full truncate text-base font-bold tabular-nums sm:text-xl text-slate-900">{value}</p>
      </div>
    </div>
  );
}

function ChartCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <section className={`${cardClass} p-4 sm:p-6`}>
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
      <div className="mt-4 sm:mt-6">{children}</div>
    </section>
  );
}

export default function DashboardPage({ sessions, trainings, onChanged }: DashboardPageProps) {
  const years = useMemo(() => listYears(sessions), [sessions]);
  const [year, setYear] = useState(() => new Date().getFullYear());
  const { buckets, summary } = useMemo(() => buildYear(sessions, year), [sessions, year]);
  const [formOpen, setFormOpen] = useState(false);

  const handleSaved = () => {
    setFormOpen(false);
    onChanged();
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tableau de bord</h1>
          <p className="mt-1 text-sm text-slate-500">Suivi des montants et des heures de formation réalisées.</p>
        </div>
        <div className="flex w-full flex-wrap items-center justify-between gap-3 sm:w-auto sm:justify-end">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            Année
            <select
              value={year}
              onChange={(event) => setYear(Number(event.target.value))}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            >
              {years.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            disabled={trainings.length === 0}
            title={trainings.length === 0 ? 'Ajoutez une thématique avant de saisir une session' : undefined}
            className={primaryButtonClass}
          >
            <Plus className="h-4 w-4" />
            Nouvelle session
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Montant total" value={formatDa(summary.total)} icon={<Banknote className="h-5 w-5 text-teal-800" />} tone="bg-teal-100" />
        <StatCard label="Montant payé" value={formatDa(summary.paid)} icon={<CheckCircle2 className="h-5 w-5 text-emerald-700" />} tone="bg-emerald-100" />
        <StatCard label="Montant non payé" value={formatDa(summary.unpaid)} icon={<Hourglass className="h-5 w-5 text-amber-700" />} tone="bg-amber-100" />
        <StatCard label="Heures réalisées" value={formatHours(summary.hours)} icon={<Clock className="h-5 w-5 text-sky-700" />} tone="bg-sky-100" />
      </div>

      <ChartCard title="Revenus mensuels" subtitle={`Montants mensuels en KDA et évolution cumulée, ${year}.`}>
        <MonthlyAmountChart buckets={buckets} />
      </ChartCard>

      <ChartCard title="Heures de formation par thématique" subtitle={`Heures réalisées par mois et par thématique, ${year}.`}>
        <HoursChart3D buckets={buckets} trainings={trainings} />
      </ChartCard>

      <section className={`${cardClass} p-4 sm:p-6`}>
        <h2 className="text-base font-semibold text-slate-900">Détail mensuel</h2>
        <p className="mt-1 text-sm text-slate-500">Sessions, jours de formation et heures réalisés par mois, avec les totaux.</p>
        <div className="mt-3 sm:mt-5">
          <MonthlyActivityTable buckets={buckets} />
        </div>
      </section>

      {formOpen && (
        <SessionFormModal
          trainings={trainings}
          editing={null}
          onSaved={handleSaved}
          onClose={() => setFormOpen(false)}
        />
      )}
    </div>
  );
}
