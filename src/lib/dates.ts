const DISPLAY_DATE = /^(\d{2})-(\d{2})-(\d{4})$/;

export function parseDisplayDate(value: string): string | null {
  const match = DISPLAY_DATE.exec(value.trim());
  if (!match) return null;
  const [, day, month, year] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  const isValid =
    date.getUTCFullYear() === Number(year) &&
    date.getUTCMonth() === Number(month) - 1 &&
    date.getUTCDate() === Number(day);
  return isValid ? `${year}-${month}-${day}` : null;
}

export function formatDisplayDate(iso: string): string {
  const [year, month, day] = iso.split('-');
  return `${day}-${month}-${year}`;
}

export function maskDisplayDateInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  let masked = digits.slice(0, 2);
  if (digits.length > 2) masked += `-${digits.slice(2, 4)}`;
  if (digits.length > 4) masked += `-${digits.slice(4, 8)}`;
  return masked;
}

// The first day counts as day 1; weekends are included.
export function addCalendarDays(startIso: string, days: number): string {
  const date = new Date(`${startIso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days - 1);
  return date.toISOString().slice(0, 10);
}

export function formatMonthLabel(monthIndex: number): string {
  return new Date(Date.UTC(2000, monthIndex, 1)).toLocaleDateString('fr-FR', {
    month: 'short',
    timeZone: 'UTC',
  });
}
