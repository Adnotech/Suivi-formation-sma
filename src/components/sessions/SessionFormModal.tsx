import { useRef, useState } from 'react';
import { AlertCircle, FileUp, Loader2 } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { errorTextClass, inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from '@/components/ui/styles';
import { createSession, updateSession } from '@/lib/api/sessions';
import { describeDataError } from '@/lib/api/errors';
import { HOURS_PER_DAY } from '@/lib/constants';
import { addCalendarDays, formatDisplayDate, maskDisplayDateInput, parseDisplayDate } from '@/lib/dates';
import { formatDa, formatHours } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { importFeuilleSuivi, describeImportError } from '@/lib/import/importFeuilleSuivi';
import type { PaymentStatus, SessionView, Training } from '@/types';

type SessionFormModalProps = {
  trainings: Training[];
  editing: SessionView | null;
  onSaved: () => void;
  onClose: () => void;
};

export default function SessionFormModal({ trainings, editing, onSaved, onClose }: SessionFormModalProps) {
  const { session, profile } = useAuth();
  const isAdmin = profile?.role === 'admin';
  const [trainingId, setTrainingId] = useState(editing?.trainingId ?? trainings[0]?.id ?? '');
  const [startInput, setStartInput] = useState(editing ? formatDisplayDate(editing.startDate) : '');
  const [status, setStatus] = useState<PaymentStatus>(editing?.status ?? 'unpaid');
  const [responsable, setResponsable] = useState(editing?.responsable ?? '');
  const [lieu, setLieu] = useState(editing?.lieu ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const training = trainings.find((item) => item.id === trainingId);
  const startIso = parseDisplayDate(startInput);
  const endIso = startIso && training ? addCalendarDays(startIso, training.days) : null;

  const handleImportFile = async (file: File) => {
    if (!session?.user.id) {
      setError('Votre session a expiré, veuillez vous reconnecter.');
      return;
    }
    setImporting(true);
    setError(null);
    try {
      const result = await importFeuilleSuivi(file, session.user.id, isAdmin);
      const themeLabel = result.trainingCreated
        ? `Thématique « ${result.training.name} » créée et session enregistrée du ${formatDisplayDate(result.extracted.startDate ?? '')} au ${formatDisplayDate(result.extracted.endDate ?? '')}.`
        : `Session enregistrée pour « ${result.training.name} » du ${formatDisplayDate(result.extracted.startDate ?? '')} au ${formatDisplayDate(result.extracted.endDate ?? '')}.`;
      window.alert(themeLabel);
      onSaved();
    } catch (importError) {
      setError(describeImportError(importError));
    } finally {
      setImporting(false);
    }
  };

  const handleSubmit = async () => {
    if (!training || !startIso || !endIso) {
      setError('Renseignez une thématique et une date de début valide (jj-mm-aaaa).');
      return;
    }
    const trimmedResponsable = responsable.trim();
    if (!trimmedResponsable) {
      setError('Renseignez le responsable pédagogique de cette session.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const input = {
        trainingId: training.id,
        startDate: startIso,
        endDate: endIso,
        status,
        responsable: trimmedResponsable,
        lieu: lieu.trim(),
      };
      if (editing) {
        await updateSession(editing.id, input);
      } else {
        await createSession(input);
      }
      onSaved();
    } catch (saveError) {
      setError(describeDataError(saveError, 'Enregistrement impossible. Veuillez réessayer.'));
      setSubmitting(false);
    }
  };

  const statusOptions: { value: PaymentStatus; label: string }[] = [
    { value: 'paid', label: 'Payé' },
    { value: 'unpaid', label: 'Non payé' },
  ];

  return (
    <Modal title={editing ? 'Modifier la session' : 'Nouvelle session'} onClose={onClose}>
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
      >
        {!editing && (
          <div className="rounded-xl border border-dashed border-teal-300 bg-teal-50 p-4">
            <div className="flex items-center gap-2">
              <FileUp className="h-4 w-4 text-teal-700" />
              <p className="text-sm font-semibold text-teal-900">Import automatique depuis une Feuille de Suivi</p>
            </div>
            <p className="mt-1 text-xs text-teal-800">
              Joignez le PDF ou une photo de la feuille : la thématique, l'animateur, les dates et le lieu sont lus puis la session est enregistrée automatiquement.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,image/*"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void handleImportFile(file);
                event.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60"
            >
              {importing && <Loader2 className="h-4 w-4 animate-spin" />}
              {importing ? 'Lecture et enregistrement…' : 'Choisir un fichier PDF ou photo'}
            </button>
          </div>
        )}

        <div>
          <label htmlFor="session-training" className={labelClass}>Thématique de formation</label>
          <select
            id="session-training"
            value={trainingId}
            onChange={(event) => setTrainingId(event.target.value)}
            className={inputClass}
          >
            {trainings.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} ({item.days} j)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="session-start" className={labelClass}>Date de début</label>
          <input
            id="session-start"
            inputMode="numeric"
            placeholder="jj-mm-aaaa"
            value={startInput}
            onChange={(event) => setStartInput(maskDisplayDateInput(event.target.value))}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="session-responsable" className={labelClass}>Responsable pédagogique</label>
          <input
            id="session-responsable"
            value={responsable}
            onChange={(event) => setResponsable(event.target.value)}
            placeholder="Ex. M. FANDI"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="session-lieu" className={labelClass}>Lieu</label>
          <input
            id="session-lieu"
            value={lieu}
            onChange={(event) => setLieu(event.target.value)}
            placeholder="Ex. AUTRES SITES SUD"
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Date de fin</p>
            <p className="mt-1 font-semibold tabular-nums text-slate-900">
              {endIso ? formatDisplayDate(endIso) : '-'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Heures</p>
            <p className="mt-1 font-semibold tabular-nums text-slate-900">
              {training ? formatHours(training.days * HOURS_PER_DAY) : '-'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Montant</p>
            <p className="mt-1 font-semibold tabular-nums text-slate-900">
              {training ? formatDa(training.days * training.dailyRate) : '-'}
            </p>
          </div>
        </div>

        <div>
          <span className={labelClass}>Statut de paiement</span>
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            {statusOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={status === option.value}
                onClick={() => setStatus(option.value)}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  status === option.value
                    ? option.value === 'paid'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-amber-400 text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p role="alert" className={errorTextClass}>
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className={secondaryButtonClass}>
            Annuler
          </button>
          <button type="submit" disabled={submitting || !startIso || !training} className={primaryButtonClass}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Enregistrer
          </button>
        </div>
      </form>
    </Modal>
  );
}
