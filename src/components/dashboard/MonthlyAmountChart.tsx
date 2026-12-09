import { formatKdaValue } from '@/lib/format';
import { formatMonthLabel } from '@/lib/dates';
import type { MonthBucket } from '@/lib/dashboard';

const HEADROOM = 1.12;
const TICK_COUNT = 4;

function niceStep(max: number) {
  const raw = Math.max(1, max) / TICK_COUNT;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const normalized = raw / magnitude;
  const factor = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  return factor * magnitude;
}

const ticks = Array.from({ length: TICK_COUNT + 1 }, (_, index) => index);

export default function MonthlyAmountChart({ buckets }: { buckets: MonthBucket[] }) {
  const monthlyTotals = buckets.map((bucket) => bucket.paid + bucket.unpaid);
  const cumulative = monthlyTotals.reduce<number[]>((acc, total) => {
    acc.push((acc[acc.length - 1] ?? 0) + total);
    return acc;
  }, []);

  const monthlyStep = niceStep(Math.max(0, ...monthlyTotals) * HEADROOM);
  const monthlyTop = monthlyStep * TICK_COUNT;
  const cumulativeStep = niceStep(Math.max(0, ...cumulative) * HEADROOM);
  const cumulativeTop = cumulativeStep * TICK_COUNT;

  const barPercent = (amount: number) => (amount / monthlyTop) * 100;
  const linePercent = (amount: number) => (amount / cumulativeTop) * 100;
  const linePoints = cumulative.map((value, index) => ({
    x: ((index + 0.5) / buckets.length) * 100,
    y: 100 - linePercent(value),
    value,
  }));

  return (
    <div>
      <div className="flex">
        <div className="relative h-44 w-8 shrink-0 sm:h-80 sm:w-14">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-1 translate-y-1/2 text-[8px] font-medium tabular-nums text-slate-500 sm:right-2 sm:text-xs"
              style={{ bottom: `${(tick / TICK_COUNT) * 100}%` }}
            >
              {formatKdaValue(monthlyStep * tick)}
            </span>
          ))}
        </div>

        <div className="relative h-44 min-w-0 flex-1 sm:h-80">
          {ticks.map((tick) => (
            <div
              key={tick}
              className="absolute inset-x-0 border-t border-slate-200"
              style={{ bottom: `${(tick / TICK_COUNT) * 100}%` }}
            />
          ))}

          <div className="flex h-full">
            {buckets.map((bucket, index) => {
              const total = monthlyTotals[index];
              const paidShare = total > 0 ? (bucket.paid / total) * 100 : 0;
              const height = barPercent(total);
              return (
                <div
                  key={bucket.month}
                  className="group relative h-full flex-1"
                  title={`${formatMonthLabel(bucket.month)} : payé ${formatKdaValue(bucket.paid)} KDA / non payé ${formatKdaValue(bucket.unpaid)} KDA`}
                >
                  <div
                    className="absolute inset-x-0.5 bottom-0 flex flex-col-reverse overflow-hidden rounded-t-sm transition-[height] duration-700 ease-out group-hover:brightness-95 sm:inset-x-2 sm:rounded-t-lg"
                    style={{ height: `${height}%` }}
                  >
                    {bucket.paid > 0 && bucket.unpaid > 0 ? (
                      <>
                        <div className="flex items-center justify-center bg-emerald-500" style={{ height: `${paidShare}%` }}>
                          <span className="rotate-90 text-[8px] font-semibold tabular-nums text-white sm:rotate-0 sm:text-[10px]">
                            {formatKdaValue(bucket.paid)}
                          </span>
                        </div>
                        <div className="flex flex-1 items-center justify-center bg-amber-400">
                          <span className="rotate-90 text-[8px] font-semibold tabular-nums text-white sm:rotate-0 sm:text-[10px]">
                            {formatKdaValue(bucket.unpaid)}
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="bg-emerald-500" style={{ height: `${paidShare}%` }} />
                        <div className="flex-1 bg-amber-400" />
                      </>
                    )}
                  </div>
                  {total > 0 && (
                    <span
                      className="pointer-events-none absolute inset-x-0 text-center text-[8px] font-semibold tabular-nums text-slate-700 transition-[bottom] duration-700 ease-out sm:text-xs"
                      style={{ bottom: `calc(${height}% + 4px)` }}
                    >
                      {formatKdaValue(total)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <svg
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <polyline
              fill="none"
              stroke="#0f766e"
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              points={linePoints.map((point) => `${point.x},${point.y}`).join(' ')}
            />
          </svg>
          {linePoints.map((point, index) => (
            <div
              key={buckets[index].month}
              title={`Cumul à ${formatMonthLabel(buckets[index].month)} : ${formatKdaValue(point.value)} KDA`}
              className="absolute h-2.5 w-2.5 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-white bg-teal-700 shadow-sm sm:h-3 sm:w-3"
              style={{ left: `${point.x}%`, bottom: `${100 - point.y}%` }}
            />
          ))}
        </div>

        <div className="relative h-44 w-9 shrink-0 sm:h-80 sm:w-16">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute left-1 translate-y-1/2 text-[8px] font-semibold tabular-nums text-teal-700 sm:left-2 sm:text-xs"
              style={{ bottom: `${(tick / TICK_COUNT) * 100}%` }}
            >
              {formatKdaValue(cumulativeStep * tick)}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-2 flex pl-8 pr-9 sm:mt-3 sm:pl-14 sm:pr-16">
        {buckets.map((bucket) => (
          <span key={bucket.month} className="flex-1 text-center text-[10px] font-medium text-slate-500 sm:text-xs">
            <span className="sm:hidden">{formatMonthLabel(bucket.month).charAt(0).toUpperCase()}</span>
            <span className="hidden sm:inline">{formatMonthLabel(bucket.month)}</span>
          </span>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-slate-600 sm:mt-5 sm:gap-5 sm:text-sm">
        <span className="inline-flex items-center gap-1.5 sm:gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500 sm:h-3 sm:w-3" /> Payé
        </span>
        <span className="inline-flex items-center gap-1.5 sm:gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-amber-400 sm:h-3 sm:w-3" /> Non payé
        </span>
        <span className="inline-flex items-center gap-1.5 sm:gap-2">
          <span className="relative h-0.5 w-4 rounded-full bg-teal-700 sm:w-5">
            <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-teal-700" />
          </span>
          Cumul annuel (axe de droite)
        </span>
      </div>
    </div>
  );
}
