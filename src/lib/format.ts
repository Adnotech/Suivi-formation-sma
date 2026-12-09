const amountFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const kdaFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

export function formatDa(amount: number): string {
  return `${amountFormat.format(amount)} DA`;
}

export function formatHours(hours: number): string {
  return `${amountFormat.format(hours)} h`;
}

export function formatKdaValue(amount: number): string {
  return kdaFormat.format(amount / 1000);
}
