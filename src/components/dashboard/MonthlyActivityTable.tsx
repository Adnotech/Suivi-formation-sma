import { formatMonthLabel } from '@/lib/dates';
import type { MonthBucket } from '@/lib/dashboard';

type MonthlyActivityTableProps = {
  buckets: MonthBucket[];
};

const headerCellClass = 'px-2 py-2.5 text-right font-semibold text-slate-700 sm:px-3';
const valueCellClass = 'border-t border-slate-100 px-2 py-2.5 text-right tabular-nums text-slate-600 sm:px-3';

function countCell(value: number) {
  return value > 0 ? String(value) : '-';
}

export default function MonthlyActivityTable({ buckets }: MonthlyActivityTableProps) {
  const totals = buckets.reduce(
    (sum, bucket) => ({
      sessionCount: sum.sessionCount + bucket.sessionCount,
      days: sum.days + bucket.days,
      hours: sum.hours + bucket.hours,
    }),
    { sessionCount: 0, days: 0, hours: 0 },
  );

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            <th scope="col" className="py-2.5 pl-2 pr-2 text-left font-semibold text-slate-700 sm:pl-3 sm:pr-3">
              Mois
            </th>
            <th scope="col" className={headerCellClass}>Sessions</th>
            <th scope="col" className={headerCellClass}>Jours</th>
            <th scope="col" className={headerCellClass}>Heures</th>
          </tr>
        </thead>
        <tbody>
          {buckets.map((bucket) => (
            <tr key={bucket.month} className="transition hover:bg-slate-50">
              <th
                scope="row"
                className="border-t border-slate-100 py-2.5 pl-2 pr-2 text-left font-medium text-slate-800 sm:pl-3 sm:pr-3"
              >
                {formatMonthLabel(bucket.month)}
              </th>
              <td className={valueCellClass}>{countCell(bucket.sessionCount)}</td>
              <td className={valueCellClass}>{countCell(bucket.days)}</td>
              <td className={valueCellClass}>{countCell(bucket.hours)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-teal-50/60 font-semibold text-teal-900">
            <th scope="row" className="border-t border-teal-100 py-2.5 pl-2 pr-2 text-left sm:pl-3 sm:pr-3">
              Total
            </th>
            <td className="border-t border-teal-100 px-2 py-2.5 text-right tabular-nums sm:px-3">{totals.sessionCount}</td>
            <td className="border-t border-teal-100 px-2 py-2.5 text-right tabular-nums sm:px-3">{totals.days}</td>
            <td className="border-t border-teal-100 px-2 py-2.5 text-right tabular-nums sm:px-3">{totals.hours}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
