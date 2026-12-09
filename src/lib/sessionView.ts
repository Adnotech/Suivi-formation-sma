import { HOURS_PER_DAY } from '@/lib/constants';
import type { SessionView, Training, TrainingSession } from '@/types';

export function toSessionViews(sessions: TrainingSession[], trainings: Training[]): SessionView[] {
  const trainingById = new Map(trainings.map((training) => [training.id, training]));
  return sessions.flatMap((session) => {
    const training = trainingById.get(session.trainingId);
    if (!training) return [];
    return [
      {
        ...session,
        training,
        hours: training.days * HOURS_PER_DAY,
        amount: training.days * training.dailyRate,
        month: session.startDate.slice(0, 7),
      },
    ];
  });
}
