import type { SessionView } from '@/types';

export type MonthBucket = {
  month: number;
  paid: number;
  unpaid: number;
  hours: number;
  days: number;
  sessionCount: number;
  hoursByTraining: Record<string, number>;
};

export type YearSummary = {
  total: number;
  paid: number;
  unpaid: number;
  hours: number;
  sessionCount: number;
};

export function listYears(sessions: SessionView[]): number[] {
  const years = new Set<number>([new Date().getFullYear()]);
  sessions.forEach((session) => years.add(Number(session.startDate.slice(0, 4))));
  return [...years].sort((a, b) => b - a);
}

export function buildYear(sessions: SessionView[], year: number) {
  const buckets: MonthBucket[] = Array.from({ length: 12 }, (_, month) => ({
    month,
    paid: 0,
    unpaid: 0,
    hours: 0,
    days: 0,
    sessionCount: 0,
    hoursByTraining: {},
  }));
  const summary: YearSummary = { total: 0, paid: 0, unpaid: 0, hours: 0, sessionCount: 0 };

  sessions.forEach((session) => {
    if (Number(session.startDate.slice(0, 4)) !== year) return;
    const bucket = buckets[Number(session.startDate.slice(5, 7)) - 1];
    bucket.hours += session.hours;
    bucket.days += session.training.days;
    bucket.sessionCount += 1;
    bucket.hoursByTraining[session.training.id] =
      (bucket.hoursByTraining[session.training.id] ?? 0) + session.hours;
    if (session.status === 'paid') {
      bucket.paid += session.amount;
      summary.paid += session.amount;
    } else {
      bucket.unpaid += session.amount;
      summary.unpaid += session.amount;
    }
    summary.total += session.amount;
    summary.hours += session.hours;
    summary.sessionCount += 1;
  });

  return { buckets, summary };
}
