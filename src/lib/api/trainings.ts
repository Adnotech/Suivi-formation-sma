import { supabase } from '@/lib/supabase';
import { DAILY_RATE_DA } from '@/lib/constants';
import type { Training, TrainingContentDay } from '@/types';

type RateRow = {
  training_id: string;
  daily_rate: number;
};

type TrainingRow = {
  id: string;
  user_id: string | null;
  name: string;
  days: number;
  content: unknown;
};

type OverrideRow = {
  training_id: string;
  name: string;
  days: number;
  content: unknown;
};

export type TrainingInput = {
  name: string;
  days: number;
  content: TrainingContentDay[];
  dailyRate?: number;
};

function parseContent(raw: unknown): TrainingContentDay[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((entry: unknown) => {
    if (typeof entry !== 'object' || entry === null) return [];
    const { day, items } = entry as { day?: unknown; items?: unknown };
    if (typeof day !== 'number' || !Array.isArray(items)) return [];
    return [{ day, items: items.filter((item): item is string => typeof item === 'string') }];
  });
}

export async function fetchTrainings(): Promise<Training[]> {
  const [trainingsResult, ratesResult, overridesResult] = await Promise.all([
    supabase
      .from('trainings')
      .select('id, user_id, name, days, content')
      .order('position', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase.from('training_rates').select('training_id, daily_rate'),
    supabase.from('training_overrides').select('training_id, name, days, content'),
  ]);
  if (trainingsResult.error) throw trainingsResult.error;
  if (ratesResult.error) throw ratesResult.error;
  if (overridesResult.error) throw overridesResult.error;

  const rateByTraining = new Map(
    ((ratesResult.data ?? []) as RateRow[]).map((row) => [row.training_id, row.daily_rate]),
  );
  const overrideByTraining = new Map(
    ((overridesResult.data ?? []) as OverrideRow[]).map((row) => [row.training_id, row]),
  );
  return ((trainingsResult.data ?? []) as TrainingRow[]).map((row) => {
    const override = overrideByTraining.get(row.id);
    return {
      id: row.id,
      name: override?.name ?? row.name,
      days: override?.days ?? row.days,
      dailyRate: rateByTraining.get(row.id) ?? DAILY_RATE_DA,
      isCustom: row.user_id !== null,
      content: parseContent(override ? override.content : row.content),
    };
  });
}

export async function upsertTrainingRate(trainingId: string, dailyRate: number): Promise<void> {
  const { error } = await supabase
    .from('training_rates')
    .upsert(
      { training_id: trainingId, daily_rate: dailyRate, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,training_id' },
    );
  if (error) throw error;
}

export async function createTraining(input: TrainingInput, isAdmin: boolean): Promise<Training> {
  const { data, error } = await supabase
    .from('trainings')
    .insert({
      name: input.name,
      days: input.days,
      content: input.content,
      position: 100,
      user_id: isAdmin ? null : undefined,
    })
    .select('id, name, days, user_id, content')
    .single();
  if (error) throw error;
  return {
    id: data.id,
    name: data.name,
    days: data.days,
    dailyRate: input.dailyRate ?? DAILY_RATE_DA,
    isCustom: data.user_id !== null,
    content: (data.content ?? []) as Training['content'],
  };
}

export async function updateTraining(
  training: Pick<Training, 'id' | 'isCustom'>,
  input: TrainingInput,
  isAdmin: boolean,
): Promise<void> {
  if (isAdmin) {
    const { error } = await supabase
      .from('trainings')
      .update({ name: input.name, days: input.days, content: input.content })
      .eq('id', training.id);
    if (error) throw error;
    return;
  }

  if (training.isCustom) {
    const { error } = await supabase
      .from('trainings')
      .update({ name: input.name, days: input.days, content: input.content })
      .eq('id', training.id);
    if (error) throw error;
    return;
  }

  const { error } = await supabase
    .from('training_overrides')
    .upsert(
      {
        training_id: training.id,
        name: input.name,
        days: input.days,
        content: input.content,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,training_id' },
    );
  if (error) throw error;
}

export async function deleteTraining(id: string): Promise<void> {
  const { error } = await supabase.from('trainings').delete().eq('id', id);
  if (error) throw error;
}
