import { supabase } from '@/lib/supabase';
import type { PaymentStatus, TrainingSession } from '@/types';

type SessionRow = {
  id: string;
  training_id: string;
  start_date: string;
  end_date: string;
  status: PaymentStatus;
  responsable: string;
  lieu: string;
};

export type SessionInput = {
  trainingId: string;
  startDate: string;
  endDate: string;
  status: PaymentStatus;
  responsable: string;
  lieu: string;
};

function toSession(row: SessionRow): TrainingSession {
  return {
    id: row.id,
    trainingId: row.training_id,
    startDate: row.start_date,
    endDate: row.end_date,
    status: row.status,
    responsable: row.responsable,
    lieu: row.lieu,
  };
}

function toRow(input: SessionInput) {
  return {
    training_id: input.trainingId,
    start_date: input.startDate,
    end_date: input.endDate,
    status: input.status,
    responsable: input.responsable,
    lieu: input.lieu,
  };
}

export async function fetchSessions(): Promise<TrainingSession[]> {
  const { data, error } = await supabase
    .from('training_sessions')
    .select('id, training_id, start_date, end_date, status, responsable, lieu')
    .order('start_date', { ascending: false });
  if (error) throw error;
  return ((data ?? []) as SessionRow[]).map(toSession);
}

export async function createSession(input: SessionInput): Promise<void> {
  const { error } = await supabase.from('training_sessions').insert(toRow(input));
  if (error) throw error;
}

export async function updateSession(id: string, input: SessionInput): Promise<void> {
  const { error } = await supabase.from('training_sessions').update(toRow(input)).eq('id', id);
  if (error) throw error;
}

export async function deleteSession(id: string): Promise<void> {
  const { error } = await supabase.from('training_sessions').delete().eq('id', id);
  if (error) throw error;
}
