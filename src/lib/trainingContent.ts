import type { TrainingContentDay } from '@/types';

const DAY_HEADER = /^jour\s*(\d+)\s*[:.-]?\s*$/i;

export function contentToText(content: TrainingContentDay[]): string {
  return content
    .flatMap((day) => [`Jour ${day.day}`, ...day.items])
    .join('\n');
}

export function parseContentText(text: string): TrainingContentDay[] {
  const days: TrainingContentDay[] = [];
  let current: TrainingContentDay | null = null;

  text.split('\n').forEach((rawLine) => {
    const line = rawLine.trim().replace(/^[-•*]\s*/, '');
    if (!line) return;
    const header = line.match(DAY_HEADER);
    if (header) {
      current = { day: Number(header[1]), items: [] };
      days.push(current);
      return;
    }
    if (!current) {
      current = { day: 1, items: [] };
      days.push(current);
    }
    current.items.push(line);
  });

  return days;
}
