import { useState, type ReactNode } from 'react';
import { CalendarDays, FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import SessionFormModal from '@/components/sessions/SessionFormModal';
import SessionReportModal from '@/components/report/SessionReportModal';
import { cardClass, primaryButtonClass } from '@/components/ui/styles';
import { describeDataError } from '@/lib/api/errors';
import { deleteSession, updateSession } from '@/lib/api/sessions';
import { formatDisplayDate } from '@/lib/dates';
import { formatDa, formatHours } from '@/lib/format';
import type { PaymentStatus, SessionView, Training } from '@/types';

type SessionsPageProps = {
  sessions: SessionView[];
  trainings: Training[];
  animateurName: string;
  onChanged: () => void;
};

type FormState = { mode: 'create' } | { mode: 'edit'; session: SessionView } | null;

export default function SessionsPage({ sessions, trainings, animateurName, onChanged }: SessionsPageProps) {
  const [formState, setFormState] = useState<FormState>(null);
  const [reportSession, setReportSession] = useState<SessionView | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const changeStatus = async (session: SessionView, status: PaymentStatus) => {
    setBusyId(session.id);
    setActionError(null);
    try {
      await updateSession(session.id, {
        trainingId: session.trainingId,
        startDate: session.startDate,
        endDate: session.endDate,
        status,
        responsable: session.responsable,
        lieu: session.lieu,
      });
      onChanged();
    } catch (error) {
      setActionError(describeDataError(error, 'Impossible de modifier le statut de paiement.'));
    } finally {
      setBusyId(null);
    }
  };

  const removeSession = async (session: SessionView) => {
    if (!window.confirm(`Supprimer la session « ${session.training.name} » du ${formatDisplayDate(session.startDate)} ?`)) return;
    setBusyId(session.id);
    setActionError(null);
    try {
      await deleteSession(session.id);
      onChanged();
    } catch (error) {
      setActionError(describeDataError(error, 'Suppression impossible. Veuillez réessayer.'));
    } finally {
      setBusyId(null);
    }
  };

  const closeForm = () => setFormState(null);

  const handleSaved = () => {
    setFormState(null);
    onChanged();
  };

  const renderActions = (session: SessionView) => {
    const busy = busyId === session.id;
    return (
      <>
        <IconButton label="Compte rendu" onClick={() => setReportSession(session)} disabled={busy}>
          <FileText className="h-4 w-4" />
        </IconButton>
        <IconButton label="Modifier" onClick={() => setFormState({ mode: 'edit', session })} disabled={busy}>
          <Pencil className="h-4 w-4" />
        </IconButton>
        <IconButton label="Supprimer" onClick={() => void removeSession(session)} disabled={busy} danger>
          <Trash2 className="h-4 w-4" />
        </IconButton>
      </>
    );
  };

  const renderStatus = (session: SessionView) => (
    <StatusToggle
      paid={session.status === 'paid'}
      disabled={busyId === session.id}
      onToggle={() => void changeStatus(session, session.status === 'paid' ? 'unpaid' : 'paid')}
    />
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Formations réalisées</h1>
          <p className="mt-1 text-sm text-slate-500">Saisissez chaque session, sa période et son statut de paiement.</p>
        </div>
        <button
          type="button"
          onClick={() => setFormState({ mode: 'create' })}
          disabled={trainings.length === 0}
          className={primaryButtonClass}
        >
          <Plus className="h-4 w-4" />
          Nouvelle session
        </button>
      </div>

      {actionError && (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {actionError}
        </p>
      )}

      {sessions.length === 0 ? (
        <div className={`${cardClass} flex flex-col items-center px-6 py-16 text-center`}>
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
            <CalendarDays className="h-7 w-7" />
          </div>
          <p className="mt-5 font-semibold text-slate-900">Aucune session enregistrée</p>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Ajoutez votre première formation réalisée pour voir les montants et les heures apparaître dans le tableau de bord.
          </p>
        </div>
      ) : (
        <>
          <ul className="space-y-2.5 sm:hidden">
            {sessions.map((session) => (
              <li key={session.id} className={`${cardClass} p-3.5`}>
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold leading-snug text-slate-900">{session.training.name}</p>
                  {renderStatus(session)}
                </div>
                <p className="mt-2 text-sm tabular-nums text-slate-600">
                  Du {formatDisplayDate(session.startDate)} au {formatDisplayDate(session.endDate)}
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-slate-500">Jours</p>
                    <p className="text-sm font-semibold tabular-nums text-slate-900">{session.training.days}</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-slate-500">Heures</p>
                    <p className="text-sm font-semibold tabular-nums text-slate-900">{formatHours(session.hours)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-slate-500">Montant</p>
                    <p className="text-sm font-semibold tabular-nums text-slate-900">{formatDa(session.amount)}</p>
                  </div>
                </div>
                <div className="mt-2 flex justify-end gap-1 border-t border-slate-100 pt-2">{renderActions(session)}</div>
              </li>
            ))}
          </ul>

          <div className={`${cardClass} hidden overflow-hidden sm:block`}>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50">
                  <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th className="px-4 py-3">Thématique</th>
                    <th className="px-4 py-3">Début</th>
                    <th className="px-4 py-3">Fin</th>
                    <th className="px-4 py-3 text-right">Jours</th>
                    <th className="px-4 py-3 text-right">Heures</th>
                    <th className="px-4 py-3 text-right">Montant</th>
                    <th className="px-4 py-3">Paiement</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {sessions.map((session) => (
                    <tr key={session.id} className="transition hover:bg-slate-50">
                      <td className="max-w-[260px] px-4 py-3 font-medium text-slate-900">
                        <span className="line-clamp-2">{session.training.name}</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums text-slate-700">{formatDisplayDate(session.startDate)}</td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums text-slate-700">{formatDisplayDate(session.endDate)}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-700">{session.training.days}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-700">{formatHours(session.hours)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-slate-900">{formatDa(session.amount)}</td>
                      <td className="px-4 py-3">{renderStatus(session)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">{renderActions(session)}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {formState && (
        <SessionFormModal
          trainings={trainings}
          editing={formState.mode === 'edit' ? formState.session : null}
          onSaved={handleSaved}
          onClose={closeForm}
        />
      )}

      {reportSession && (
        <SessionReportModal
          session={reportSession}
          animateurName={animateurName}
          onClose={() => setReportSession(null)}
        />
      )}
    </div>
  );
}

function StatusToggle({ paid, disabled, onToggle }: { paid: boolean; disabled: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      title="Changer le statut de paiement"
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition disabled:opacity-60 ${
        paid ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' : 'bg-amber-100 text-amber-900 hover:bg-amber-200'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${paid ? 'bg-emerald-600' : 'bg-amber-500'}`} />
      {paid ? 'Payé' : 'Non payé'}
    </button>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled: boolean;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg p-2 text-slate-500 transition disabled:opacity-50 sm:p-2 ${
        danger ? 'hover:bg-rose-50 hover:text-rose-700' : 'hover:bg-slate-100 hover:text-slate-900'
      }`}
    >
      {children}
    </button>
  );
}
