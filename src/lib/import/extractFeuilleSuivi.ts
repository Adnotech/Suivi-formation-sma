const REPORT_LIEU = 'AUTRES SITES SUD';

export interface ExtractedFeuilleSuivi {
  themeName: string;
  animateur: string;
  responsable: string;
  lieu: string;
  startDate: string | null;
  endDate: string | null;
  rawText: string;
}

const THEME_RE = /^(?:module|th[ée]matique)\s*:\s*(.+)$/i;
const ANIMATEUR_RE = /^animateur\s*:\s*(.+)$/i;
const LIEU_RE = /^lieu\s*:\s*(.+)$/i;
const RESPONSABLE_RE = /^le\s+responsable\s+du\s+module/i;
const SIGNATURE_RE = /^signature/i;
const IMPRIME_RE = /^imprim[ée]\s+le/i;
const PERIODE_RE = /du\s+(\d{2})[/.\-](\d{2})[/.\-](\d{4})\s+au\s+(\d{2})[/.\-](\d{2})[/.\-](\d{4})/i;

function toIsoDate(day: string, month: string, year: string): string | null {
  const d = Number(day);
  const m = Number(month);
  const y = Number(year);
  if (!Number.isInteger(d) || !Number.isInteger(m) || !Number.isInteger(y)) return null;
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 2000 || y > 2100) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function extractFromPeriodLine(line: string): { start: string | null; end: string | null } {
  const match = line.match(PERIODE_RE);
  if (!match) return { start: null, end: null };
  return {
    start: toIsoDate(match[1], match[2], match[3]),
    end: toIsoDate(match[4], match[5], match[6]),
  };
}

export function extractFeuilleSuiviFromLines(lines: string[]): ExtractedFeuilleSuivi | null {
  const normalized = lines
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line.length > 0);
  if (!normalized.some((line) => /feuille de suivi/i.test(line))) return null;

  let themeName: string | null = null;
  let animateur = '';
  let responsable = '';
  let lieu = '';
  let startDate: string | null = null;
  let endDate: string | null = null;

  for (let i = 0; i < normalized.length; i++) {
    const line = normalized[i];

    if (!themeName) {
      const themeMatch = line.match(THEME_RE);
      if (themeMatch) themeName = themeMatch[1].trim();
    }

    if (!animateur) {
      const animateurMatch = line.match(ANIMATEUR_RE);
      if (animateurMatch) animateur = animateurMatch[1].trim();
    }

    if (!lieu) {
      const lieuMatch = line.match(LIEU_RE);
      if (lieuMatch) lieu = lieuMatch[1].trim();
    }

    if (!startDate && /p[ée]riode/i.test(line)) {
      const period = extractFromPeriodLine(line);
      if (period.start && period.end) {
        startDate = period.start;
        endDate = period.end;
      }
    }

    if (!responsable) {
      if (RESPONSABLE_RE.test(line)) {
        const inline = line.replace(/^le\s+responsable\s+du\s+module\s*[:\-]?\s*/i, '').trim();
        if (inline && !SIGNATURE_RE.test(inline) && !IMPRIME_RE.test(inline)) {
          responsable = inline;
        } else {
          for (let j = i + 1; j < normalized.length && j <= i + 3; j++) {
            const candidate = normalized[j].trim();
            if (!candidate || SIGNATURE_RE.test(candidate) || IMPRIME_RE.test(candidate)) continue;
            responsable = candidate;
            break;
          }
        }
      }
    }
  }

  if (!themeName || !startDate || !endDate) return null;

  return {
    themeName,
    animateur,
    responsable,
    lieu: lieu || REPORT_LIEU,
    startDate,
    endDate,
    rawText: normalized.join('\n'),
  };
}

async function extractFeuilleSuiviFromPdf(file: File): Promise<ExtractedFeuilleSuivi | null> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).toString();

  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;

  const items: Array<{ str: string; x: number; y: number }> = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    for (const item of content.items) {
      if ('str' in item && item.str.trim()) {
        items.push({
          str: item.str,
          x: item.transform[4],
          y: item.transform[5],
        });
      }
    }
  }


  const rows: Array<{ y: number; parts: Array<{ x: number; str: string }> }> = [];
  for (const item of items) {
    let row = rows.find((r) => Math.abs(r.y - item.y) <= 3);
    if (!row) {
      row = { y: item.y, parts: [] };
      rows.push(row);
    }
    row.parts.push({ x: item.x, str: item.str });
  }
  const lines = rows
    .map((row) => row.parts.sort((a, b) => a.x - b.x).map((p) => p.str).join(' '))
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  return extractFeuilleSuiviFromLines(lines);
}

async function extractFeuilleSuiviFromImage(file: File): Promise<ExtractedFeuilleSuivi | null> {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('fra');
  try {
    const url = URL.createObjectURL(file);
    try {
      const { data } = await worker.recognize(url);
      const lines = data.text.split('\n').map((line) => line.replace(/\s+/g, ' ').trim()).filter(Boolean);
      return extractFeuilleSuiviFromLines(lines);
    } finally {
      URL.revokeObjectURL(url);
    }
  } finally {
    await worker.terminate();
  }
}

export async function extractFeuilleSuivi(file: File): Promise<ExtractedFeuilleSuivi | null> {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    return extractFeuilleSuiviFromPdf(file);
  }
  return extractFeuilleSuiviFromImage(file);
}
