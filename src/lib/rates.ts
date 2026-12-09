import { HOURS_PER_DAY } from '@/lib/constants';

export function hourlyRateOf(dailyRate: number): number {
  return Math.round(dailyRate / HOURS_PER_DAY);
}
