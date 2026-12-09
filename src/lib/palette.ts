export const TRAINING_COLORS = [
  { base: '#0f766e', light: '#2dd4bf', dark: '#115e59' },
  { base: '#0369a1', light: '#38bdf8', dark: '#075985' },
  { base: '#15803d', light: '#4ade80', dark: '#166534' },
  { base: '#b45309', light: '#fbbf24', dark: '#92400e' },
  { base: '#be123c', light: '#fb7185', dark: '#9f1239' },
  { base: '#475569', light: '#94a3b8', dark: '#334155' },
  { base: '#c2410c', light: '#fb923c', dark: '#9a3412' },
  { base: '#0e7490', light: '#22d3ee', dark: '#155e75' },
];

export function trainingColor(index: number) {
  return TRAINING_COLORS[index % TRAINING_COLORS.length];
}
