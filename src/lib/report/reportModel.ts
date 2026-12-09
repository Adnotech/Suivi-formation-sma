import { formatDisplayDate } from '@/lib/dates';
import type { SessionView } from '@/types';

function formatReportDate(iso: string): string {
  return formatDisplayDate(iso).replace(/-/g, '/');
}

export const REPORT_LIEU = 'AUTRES SITES SUD';
export const REPORT_REAL_START = '08H30';
export const REPORT_REAL_END = '15H30';

export const REPORT_HORAIRES_PREVUS = [
  { libelle: 'Début du cours', heure: '08h30' },
  { libelle: 'Pause', heure: '10h30' },
  { libelle: 'Déjeuner', heure: '12h00' },
  { libelle: 'Reprise', heure: '13h00' },
  { libelle: 'Pause', heure: '/' },
  { libelle: 'Fin du cours', heure: '15h30' },
];

export const REPORT_NOTES = [
  'Les retards des apprenants, au-delà de Cinq minutes, doivent être reportés par l’animateur sur la feuille d’assiduité du présent compte rendu.',
  'Au début de la session l’animateur informe les apprenants que leurs états d’assiduité (état des retards) seront transmis à leurs structures d’appartenance.',
];

export type ReportDay = {
  day: number;
  debut: string;
  fin: string;
  items: string[];
};

export type ReportModel = {
  animateur: string;
  intitule: string;
  responsable: string;
  lieu: string;
  dateDebut: string;
  dateFin: string;
  horairesPrevus: typeof REPORT_HORAIRES_PREVUS;
  notes: string[];
  jours: ReportDay[];
};

export function buildReportModel(session: SessionView, animateur: string): ReportModel {
  const jours = Array.from({ length: session.training.days }, (_, index) => {
    const day = index + 1;
    const content = session.training.content.find((entry) => entry.day === day);
    return {
      day,
      debut: REPORT_REAL_START,
      fin: REPORT_REAL_END,
      items: content?.items ?? [],
    };
  });

  return {
    animateur,
    intitule: session.training.name,
    responsable: session.responsable,
    lieu: session.lieu || REPORT_LIEU,
    dateDebut: formatReportDate(session.startDate),
    dateFin: formatReportDate(session.endDate),
    horairesPrevus: REPORT_HORAIRES_PREVUS,
    notes: REPORT_NOTES,
    jours,
  };
}
