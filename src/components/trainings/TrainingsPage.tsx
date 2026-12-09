import { useState } from 'react';
import { BookOpen, ChevronDown, Pencil, Plus, SquarePen, Trash2 } from 'lucide-react';
import TrainingFormModal from '@/components/trainings/TrainingFormModal';
import TrainingRatesModal from '@/components/trainings/TrainingRatesModal';
import { cardClass, primaryButtonClass } from '@/components/ui/styles';
import { deleteTraining } from '@/lib/api/trainings';
import { describeDataError } from '@/lib/api/errors';
import { HOURS_PER_DAY } from '@/lib/constants';
import { formatDa, formatHours } from '@/lib/format';
import { trainingColor } from '@/lib/palette';
import { hourlyRateOf } from '@/lib/rates';
import type { Training } from '@/types';

type TrainingsPageProps = {
  trainings: Training[];
  isAdmin: boolean;
  onChanged: () => void;
};

export default function TrainingsPage({ trainings, isAdmin, onChanged }: TrainingsPageProps) {
  const [showForm, setShowForm] = useState(false);
  const [ratesTraining, setRatesTraining] = useState<Training | null>(null);
  const [editTarget, setEditTarget] = useState<Training | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const removeTraining = async (training: Training) => {
    if (!window.confirm(`Supprimer la thématique « ${training.name} » ?`)) return;
    setBusyId(training.id);
    setActionError(null);
    try {
      await deleteTraining(training.id);
      onChanged();
    } catch (error) {
      setActionError(describeDataError(error, 'Suppression impossible. Veuillez réessayer.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Catalogue des thématiques</h1>
          <p className="mt-1 text-sm text-slate-500">
            Chaque thématique définit sa durée en jours, ses heures et son montant selon son taux journalier.
          </p>
        </div>
        <button type="button" onClick={() => setShowForm(true)} className={primaryButtonClass}>
          <Plus className="h-4 w-4" />
          Nouvelle thématique
        </button>
      </div>

      {actionError && (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {actionError}
        </p>
      )}

      <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
        {isAdmin
          ? 'En tant qu’administrateur, vos thématiques s’appliquent à tous les utilisateurs. Vous pouvez aussi les supprimer.'
          : 'Vous pouvez créer et renseigner les thématiques. La suppression est réservée à l’administrateur.'}
      </p>

      {trainings.length === 0 ? (
        <div className={`${cardClass} flex flex-col items-center px-6 py-16 text-center`}>
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
            <BookOpen className="h-7 w-7" />
          </div>
          <p className="mt-5 font-semibold text-slate-900">Aucune thématique disponible</p>
          <p className="mt-1 max-w-sm text-sm text-slate-500">Ajoutez une thématique pour pouvoir planifier des sessions.</p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {trainings.map((training, index) => {
            const color = trainingColor(index);
            const busy = busyId === training.id;
            return (
              <li key={training.id} className={`${cardClass} overflow-hidden transition hover:shadow-md`}>
                <div className="flex gap-4 p-5">
                  <span className="mt-1 h-10 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: color.base }} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-slate-900">{training.name}</h2>
                      {!training.isCustom && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                          Catalogue
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {training.days} jour{training.days > 1 ? 's' : ''} - {formatHours(training.days * HOURS_PER_DAY)} - {formatDa(training.days * training.dailyRate)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Taux journalier {formatDa(training.dailyRate)} · Prix horaire {formatDa(hourlyRateOf(training.dailyRate))}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-start gap-1">
                    <button
                      type="button"
                      aria-label={`Modifier les tarifs de ${training.name}`}
                      title="Modifier les tarifs"
                      disabled={busy}
                      onClick={() => setRatesTraining(training)}
                      className="rounded-lg p-2 text-slate-500 transition hover:bg-teal-50 hover:text-teal-700 disabled:opacity-50"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Modifier ${training.name}`}
                      title="Modifier la thématique"
                      disabled={busy}
                      onClick={() => setEditTarget(training)}
                      className="rounded-lg p-2 text-slate-500 transition hover:bg-teal-50 hover:text-teal-700 disabled:opacity-50"
                    >
                      <SquarePen className="h-4 w-4" />
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        aria-label={`Supprimer ${training.name}`}
                        title="Supprimer"
                        disabled={busy}
                        onClick={() => void removeTraining(training)}
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {training.content.length > 0 && (
                  <details className="group border-t border-slate-100 bg-slate-50/60">
                    <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-3 text-sm font-medium text-slate-700 transition hover:text-slate-900">
                      Voir le contenu pédagogique
                      <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
                    </summary>
                    <div className="space-y-3 px-5 pb-4">
                      {training.content.map((day) => (
                        <div key={day.day}>
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Jour {day.day}</p>
                          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-700">
                            {day.items.map((item, itemIndex) => (
                              <li key={itemIndex}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {showForm && (
        <TrainingFormModal
          isAdmin={isAdmin}
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            onChanged();
          }}
        />
      )}

      {editTarget && (
        <TrainingFormModal
          training={editTarget}
          isAdmin={isAdmin}
          onClose={() => setEditTarget(null)}
          onSaved={() => {
            setEditTarget(null);
            onChanged();
          }}
        />
      )}

      {ratesTraining && (
        <TrainingRatesModal
          training={ratesTraining}
          onClose={() => setRatesTraining(null)}
          onSaved={() => {
            setRatesTraining(null);
            onChanged();
          }}
        />
      )}
    </div>
  );
}
