import { formatHours } from '@/lib/format';
import { formatMonthLabel } from '@/lib/dates';
import { trainingColor } from '@/lib/palette';
import type { MonthBucket } from '@/lib/dashboard';
import type { Training } from '@/types';

type HoursChart3DProps = {
  buckets: MonthBucket[];
  trainings: Training[];
};

export default function HoursChart3D({ buckets, trainings }: HoursChart3DProps) {
  const maxTotal = Math.max(1, ...buckets.map((bucket) => bucket.hours));

  return (
    <div>
      <div className="flex h-40 items-end gap-0.5 drop-shadow-[0_6px_4px_rgba(15,23,42,0.18)] sm:h-72 sm:gap-3">
        {buckets.map((bucket) => (
          <div key={bucket.month} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end">
            <span className="mb-0.5 text-[9px] font-semibold tabular-nums text-slate-700 sm:mb-1 sm:text-[10px]">
              {bucket.hours > 0 ? bucket.hours : ''}
            </span>
            <div
              className="flex w-full max-w-[36px] flex-col-reverse transition-[height] duration-700 ease-out sm:max-w-[44px]"
              style={{ height: `${(bucket.hours / maxTotal) * 100}%` }}
            >
              {trainings.map((training, index) => {
                const hours = bucket.hoursByTraining[training.id] ?? 0;
                if (hours === 0) return null;
                const color = trainingColor(index);
                return (
                  <div
                    key={training.id}
                    title={`${training.name} : ${formatHours(hours)}`}
                    className="w-full border-t border-white/50 transition-[filter] group-hover:brightness-95"
                    style={{
                      height: `${(hours / bucket.hours) * 100}%`,
                      background: `linear-gradient(90deg, ${color.light} 0%, ${color.base} 45%, ${color.dark} 100%)`,
                    }}
                  />
                );
              })}
            </div>
            <span
              className="mt-1.5 text-[10px] font-medium text-slate-500 sm:mt-2 sm:text-xs"
              title={formatMonthLabel(bucket.month)}
            >
              <span className="sm:hidden">{formatMonthLabel(bucket.month).charAt(0).toUpperCase()}</span>
              <span className="hidden sm:inline">{formatMonthLabel(bucket.month)}</span>
            </span>
          </div>
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] text-slate-600 sm:mt-5 sm:gap-x-5 sm:gap-y-2 sm:text-sm">
        {trainings.map((training, index) => (
          <li key={training.id} className="inline-flex items-center gap-1.5 sm:gap-2">
            <span
              className="h-2.5 w-2.5 rounded-sm sm:h-3 sm:w-3"
              style={{ background: trainingColor(index).base }}
            />
            {training.name}
          </li>
        ))}
      </ul>
    </div>
  );
}
