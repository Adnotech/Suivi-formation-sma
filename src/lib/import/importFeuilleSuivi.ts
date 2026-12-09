import { addCalendarDays } from '@/lib/dates';
import { createTraining, fetchTrainings } from '@/lib/api/trainings';
import { createSession } from '@/lib/api/sessions';
import { extractFeuilleSuivi, type ExtractedFeuilleSuivi } from './extractFeuilleSuivi';
import type { Training } from '@/types';

const BUCKET = 'documents';
const ALLOWED_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/heic', 'image/heif'];
const MAX_SIZE_BYTES = 15 * 1024 * 1024;

export class ImportFeuilleError extends Error {}

export async function uploadImportedFile(file: File, userId: string): Promise<string> {
  const { supabase } = await import('@/lib/supabase');
  const cleanName = file.name.replace(/[^\w.\-]+/g, '_').slice(-80) || 'document';
  const path = `${userId}/${Date.now()}-${cleanName}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });
  if (error) {
    throw new ImportFeuilleError("Impossible d'enregistrer le fichier dans l'espace de stockage.");
  }
  return path;
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

function findTrainingByTheme(trainings: Training[], themeName: string): Training | null {
  const target = normalize(themeName);
  return trainings.find((training) => normalize(training.name) === target) ?? null;
}

export interface ImportResult {
  training: Training;
  trainingCreated: boolean;
  storagePath: string;
  extracted: ExtractedFeuilleSuivi;
}

export async function importFeuilleSuivi(
  file: File,
  userId: string,
  isAdmin: boolean,
): Promise<ImportResult> {
  const lowered = file.name.toLowerCase();
  const typeOk =
    file.type === 'application/pdf' ||
    file.type.startsWith('image/') ||
    lowered.endsWith('.pdf') ||
    /\.(png|jpe?g|webp|heic|heif)$/.test(lowered);
  if (!typeOk || (file.type && !ALLOWED_TYPES.includes(file.type) && !file.type.startsWith('image/') && file.type !== 'application/pdf')) {
    throw new ImportFeuilleError('Format non supporté. Utilisez un fichier PDF ou une photo (PNG, JPEG).');
  }
  if (file.size > MAX_SIZE_BYTES) {
    throw new ImportFeuilleError('Le fichier est trop volumineux (15 Mo maximum).');
  }

  const extracted = await extractFeuilleSuivi(file);
  if (!extracted || !extracted.startDate || !extracted.endDate) {
    throw new ImportFeuilleError(
      "Impossible de lire la feuille de suivi : vérifiez qu'il s'agit bien d'une Feuille de Suivi Formation lisible (PDF texte ou photo nette).",
    );
  }

  const trainings = await fetchTrainings();
  let training = findTrainingByTheme(trainings, extracted.themeName);
  let trainingCreated = false;

  if (!training) {
    const start = new Date(`${extracted.startDate}T00:00:00Z`);
    const end = new Date(`${extracted.endDate}T00:00:00Z`);
    const spanDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1);
    const days = Math.min(30, Math.max(1, spanDays));
    training = await createTraining({ name: extracted.themeName, days, content: [] }, isAdmin);
    trainingCreated = true;
  }

  const storagePath = await uploadImportedFile(file, userId);

  await createSession({
    trainingId: training.id,
    startDate: extracted.startDate,
    endDate: extracted.endDate,
    status: 'unpaid',
    responsable: extracted.responsable || extracted.animateur || '',
    lieu: extracted.lieu,
  });

  return { training, trainingCreated, storagePath, extracted };
}

export function describeImportError(error: unknown): string {
  if (error instanceof ImportFeuilleError) return error.message;
  const code = typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : '';
  if (code === '23505') return 'Une thématique portant ce nom existe déjà.';
  if (code === '23P01') return 'Une session existe déjà sur cette période pour votre compte.';
  return "L'import a échoué. Vérifiez le fichier et réessayez.";
}
