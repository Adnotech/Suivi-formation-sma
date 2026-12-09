import { useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { errorTextClass, inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from '@/components/ui/styles';
import { describeDataError } from '@/lib/api/errors';
import { upsertTrainingRate } from '@/lib/api/trainings';
import { HOURS_PER_DAY } from '@/lib/constants';
import { hourlyRateOf } from '@/lib/rates';
import type { Training } from '@/types';

type TrainingRatesModalProps = {
  training: Training;
  onSaved: () => void;
  onClose: () => void;
};

function parseRate(value: string): number | null {
  const parsed = Number(value);
  return value.trim() !== '' && Number.isInteger(parsed) && parsed >= 0 ? parsed : null;
}

export default function TrainingRatesModal({ training, onSaved, onClose }: TrainingRatesModalProps) {
  const [dailyInput, setDailyInput] = useState(String(training.dailyRate));
  const [hourlyInput, setHourlyInput] = useState(String(hourlyRateOf(training.dailyRate)));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDailyChange = (value: string) => {
    setDailyInput(value);
    const daily = parseRate(value);
    setHourlyInput(daily === null ? '' : String(hourlyRateOf(daily)));
  };

  const handleHourlyChange = (value: string) => {
    setHourlyInput(value);
    const hourly = parseRate(value);
    setDailyInput(hourly === null ? '' : String(hourly * HOURS_PER_DAY));
  };

  const handleSubmit = async () => {
    const dailyRate = parseRate(dailyInput);
    if (dailyRate === null) {
      setError('Le taux journalier doit être un montant entier positif.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await upsertTrainingRate(training.id, dailyRate);
      onSaved();
    } catch (saveError) {
      setError(describeDataError(saveError, 'Enregistrement impossible. Veuillez réessayer.'));
      setSubmitting(false);
    }
  };

  return (
    <Modal title={`Tarifs · ${training.name}`} onClose={onClose} width="md">
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
      >
        <p className="text-sm text-slate-500">
          Le prix horaire et le taux journalier se calculent automatiquement l'un à partir de l'autre ({HOURS_PER_DAY} heures par jour).
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="rate-daily" className={labelClass}>Taux journalier (DA)</label>
            <input
              id="rate-daily"
              type="number"
              min={0}
              inputMode="numeric"
              value={dailyInput}
              onChange={(event) => handleDailyChange(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="rate-hourly" className={labelClass}>Prix horaire (DA)</label>
            <input
              id="rate-hourly"
              type="number"
              min={0}
              inputMode="numeric"
              value={hourlyInput}
              onChange={(event) => handleHourlyChange(event.target.value)}
              className={inputClass}
            />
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
          <button type="submit" disabled={submitting} className={primaryButtonClass}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Enregistrer les tarifs
          </button>
        </div>
      </form>
    </Modal>
  );
}
