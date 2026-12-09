import { useCallback, useEffect, useState } from 'react';
import { fetchSessions } from '@/lib/api/sessions';
import { fetchTrainings } from '@/lib/api/trainings';
import type { Training, TrainingSession } from '@/types';

type LoadStatus = 'loading' | 'ready' | 'error';

type TrainingDataState = {
  status: LoadStatus;
  trainings: Training[];
  sessions: TrainingSession[];
};

export function useTrainingData() {
  const [state, setState] = useState<TrainingDataState>({
    status: 'loading',
    trainings: [],
    sessions: [],
  });

  const load = useCallback(async () => {
    try {
      const [trainings, sessions] = await Promise.all([fetchTrainings(), fetchSessions()]);
      setState({ status: 'ready', trainings, sessions });
    } catch {
      setState((previous) => ({ ...previous, status: 'error' }));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { ...state, reload: load };
}
