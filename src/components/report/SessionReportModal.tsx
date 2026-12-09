import { useState } from 'react';
import { AlertCircle, Download, FileText, Loader2, Printer } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { errorTextClass, labelClass, primaryButtonClass, secondaryButtonClass } from '@/components/ui/styles';
import { buildReportHtml } from '@/lib/report/buildReportHtml';
import { buildReportModel } from '@/lib/report/reportModel';
import { downloadReportDocx, printReportHtml } from '@/lib/report/reportExport';
import type { SessionView } from '@/types';

type SessionReportModalProps = {
  session: SessionView;
  animateurName: string;
  onClose: () => void;
};

export default function SessionReportModal({ session, animateurName, onClose }: SessionReportModalProps) {
  const [busy, setBusy] = useState<'word' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const model = buildReportModel(session, animateurName);

  const handleWord = async () => {
    setBusy('word');
    setError(null);
    try {
      await downloadReportDocx(model);
    } catch {
      setError('Le téléchargement Word a échoué. Veuillez réessayer.');
    } finally {
      setBusy(null);
    }
  };

  const handlePrint = async () => {
    setError(null);
    try {
      printReportHtml(await buildReportHtml(model));
    } catch {
      setError('La préparation du compte rendu a échoué. Veuillez réessayer.');
    }
  };

  return (
    <Modal title="Compte rendu de session" onClose={onClose} width="lg">
      <div className="space-y-6">
        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Formation</p>
          <p className="mt-1 font-semibold text-slate-900">{session.training.name}</p>
          <p className="mt-1 text-sm text-slate-600">
            Du {model.dateDebut} au {model.dateFin} - {session.training.days} jour{session.training.days > 1 ? 's' : ''}
          </p>
        </div>

        <div>
          <p className={labelClass}>Exporter le compte rendu</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button type="button" onClick={() => void handleWord()} disabled={busy !== null} className={primaryButtonClass}>
              {busy === 'word' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Word (.docx)
            </button>
            <button type="button" onClick={() => void handlePrint()} className={secondaryButtonClass}>
              <FileText className="h-4 w-4" />
              PDF
            </button>
            <button type="button" onClick={() => void handlePrint()} className={secondaryButtonClass}>
              <Printer className="h-4 w-4" />
              Imprimer
            </button>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Pour le PDF, choisissez « Enregistrer au format PDF » dans la boîte d’impression.
          </p>
        </div>

        {error && (
          <p role="alert" className={errorTextClass}>
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
