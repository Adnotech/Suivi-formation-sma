import { useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { errorTextClass, inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from '@/components/ui/styles';
import { createTraining, updateTraining } from '@/lib/api/trainings';
import { describeDataError } from '@/lib/api/errors';
import { contentToText, parseContentText } from '@/lib/trainingContent';
import type { Training } from '@/types';

type TrainingFormModalProps = {
  training?: Training;
  isAdmin: boolean;
  onSaved: () => void;
  onClose: () => void;
};

const MIN_DAYS = 1;
const MAX_DAYS = 30;

export default function TrainingFormModal({ training, isAdmin, onSaved, onClose }: TrainingFormModalProps) {
  const [name, setName] = useState(training?.name ?? '');
  const [daysInput, setDaysInput] = useState(training ? String(training.days) : '');
  const [contentText, setContentText] = useState(training ? contentToText(training.content) : '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    const trimmedName = name.trim();
    const days = Number(daysInput);
    if (!trimmedName) {
      setError('Donnez un nom à la thématique.');
      return;
    }
    if (!Number.isInteger(days) || days < MIN_DAYS || days > MAX_DAYS) {
      setError(`Le nombre de jours doit être compris entre ${MIN_DAYS} et ${MAX_DAYS}.`);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const input = { name: trimmedName, days, content: parseContentText(contentText) };
      if (training) {
        await updateTraining(training, input, isAdmin);
      } else {
        await createTraining(input, isAdmin);
      }
      onSaved();
    } catch (saveError) {
      setError(describeDataError(saveError, 'Enregistrement impossible. Veuillez réessayer.'));
      setSubmitting(false);
    }
  };

  return (
    <Modal title={training ? `Modifier · ${training.name}` : 'Nouvelle thématique'} onClose={onClose} width="lg">
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_140px]">
          <div>
            <label htmlFor="training-name" className={labelClass}>Nom de la thématique</label>
            <input
              id="training-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ex. Gestion des stocks"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="training-days" className={labelClass}>Nombre de jours</label>
            <input
              id="training-days"
              type="number"
              min={MIN_DAYS}
              max={MAX_DAYS}
              inputMode="numeric"
              value={daysInput}
              onChange={(event) => setDaysInput(event.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="training-content" className={labelClass}>Contenu pédagogique</label>
          <textarea
            id="training-content"
            rows={9}
            value={contentText}
            onChange={(event) => setContentText(event.target.value)}
            placeholder={'Jour 1\nPremière notion abordée\nDeuxième notion abordée\nJour 2\nNotion du second jour'}
            className={`${inputClass} font-mono text-[13px] leading-relaxed`}
          />
          <p className="mt-2 text-xs text-slate-500">
            Écrivez « Jour 1 », « Jour 2 »… sur une ligne seule, puis un élément de contenu par ligne.
          </p>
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
          <button type="submit" disabled={submitting} className={primaryButtonClass}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {training ? 'Enregistrer les modifications' : 'Ajouter la thématique'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
