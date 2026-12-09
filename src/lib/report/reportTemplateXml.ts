import type { ReportModel } from '@/lib/report/reportModel';

const TOP_LEVEL_ELEMENT = /<w:tbl>[\s\S]*?<\/w:tbl>|<w:p[ >][\s\S]*?<\/w:p>/g;
const TITLE_RUN_PROPS = '<w:rPr><w:b/><w:sz w:val="40"/></w:rPr>';
const BOLD_RUN_PROPS = '<w:rPr><w:b/></w:rPr>';
const DATE_GAP = '    ';

type Piece = { text: string; rPr?: string };

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function textOf(xml: string): string {
  return [...xml.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((match) => match[1]).join('');
}

function paragraphProps(paragraph: string): string {
  return paragraph.match(/<w:pPr>[\s\S]*?<\/w:pPr>/)?.[0] ?? '';
}

function paragraphWith(prototype: string, pieces: Piece[]): string {
  const runs = pieces
    .map((piece) => `<w:r>${piece.rPr ?? ''}<w:t xml:space="preserve">${escapeXml(piece.text)}</w:t></w:r>`)
    .join('');
  return `<w:p>${paragraphProps(prototype)}${runs}</w:p>`;
}

function labelledParagraph(prototype: string, label: string, value: string): string {
  return paragraphWith(prototype, [
    { text: `${label} : `, rPr: BOLD_RUN_PROPS },
    { text: value },
  ]);
}

function periodParagraph(prototype: string, prefix: string, model: ReportModel): string {
  return paragraphWith(prototype, [
    { text: `${prefix} `, rPr: BOLD_RUN_PROPS },
    { text: 'Du : ', rPr: BOLD_RUN_PROPS },
    { text: `${model.dateDebut}${DATE_GAP}` },
    { text: 'Au : ', rPr: BOLD_RUN_PROPS },
    { text: model.dateFin },
  ]);
}

function cellWith(cell: string, lines: string[]): string {
  const tcPr = cell.match(/<w:tcPr>[\s\S]*?<\/w:tcPr>/)?.[0] ?? '';
  const prototype = cell.match(/<w:p[ >][\s\S]*?<\/w:p>/)?.[0] ?? '';
  const firstRun = prototype.match(/<w:r[ >][\s\S]*?<\/w:r>/)?.[0] ?? '';
  const rPr = firstRun.match(/<w:rPr>[\s\S]*?<\/w:rPr>/)?.[0] ?? '';
  const pPr = paragraphProps(prototype);
  const paragraphs = lines
    .map((line) => `<w:p>${pPr}<w:r>${rPr}<w:t xml:space="preserve">${escapeXml(line)}</w:t></w:r></w:p>`)
    .join('');
  return `<w:tc>${tcPr}${paragraphs}</w:tc>`;
}

function rowWith(row: string, cellLines: string[][]): string {
  const cells = row.match(/<w:tc[ >][\s\S]*?<\/w:tc>/g) ?? [];
  const opening = row.slice(0, row.indexOf('<w:tc'));
  const filled = cells.map((cell, index) => (cellLines[index] ? cellWith(cell, cellLines[index]) : cell));
  return `${opening}${filled.join('')}</w:tr>`;
}

function tableWithRows(table: string, rows: string[]): string {
  const first = table.indexOf('<w:tr');
  const last = table.lastIndexOf('</w:tr>') + '</w:tr>'.length;
  return table.slice(0, first) + rows.join('') + table.slice(last);
}

function fillDayContentTable(table: string, model: ReportModel): string {
  const [header = '', prototype = ''] = table.match(/<w:tr[ >][\s\S]*?<\/w:tr>/g) ?? [];
  const plainPrototype = prototype.replace(/<w:numPr>[\s\S]*?<\/w:numPr>/g, '').replace(/<w:ind\b[^>]*\/>/g, '');
  const dayRows = model.jours.map((day) =>
    rowWith(plainPrototype, [[`Jour ${day.day}`], [day.debut], [day.fin], day.items.length ? day.items : ['']])
  );
  return tableWithRows(table, [header, ...dayRows]);
}

function fillAttendanceTable(table: string, model: ReportModel): string {
  const [header = '', prototype = ''] = table.match(/<w:tr[ >][\s\S]*?<\/w:tr>/g) ?? [];
  const dayRows = model.jours.map((day) => rowWith(prototype, [[`Jour ${day.day}`]]));
  return tableWithRows(table, [header, ...dayRows]);
}

function fillElement(element: string, model: ReportModel): string {
  if (element.startsWith('<w:tbl>')) {
    const text = textOf(element);
    if (text.includes('Heure début')) return fillDayContentTable(element, model);
    if (text.includes('Nom et prénom de l’apprenant')) return fillAttendanceTable(element, model);
    return element;
  }

  const text = textOf(element);
  if (text.startsWith('Compte rendu d’une session')) {
    return paragraphWith(element, [
      { text: `Compte rendu d’une session de formation « ${model.intitule} »`, rPr: TITLE_RUN_PROPS },
    ]);
  }
  if (text.startsWith('Nom et prénom de l’animateur')) {
    return labelledParagraph(element, 'Nom et prénom de l’animateur', model.animateur);
  }
  if (text.startsWith('Intitulé de la session')) {
    return labelledParagraph(element, 'Intitulé de la session', model.intitule);
  }
  if (text.startsWith('Responsable pédagogique')) {
    return labelledParagraph(element, 'Responsable pédagogique', model.responsable);
  }
  if (text.startsWith('Période')) return periodParagraph(element, 'Période :', model);
  if (text.startsWith('Lieu')) return labelledParagraph(element, 'Lieu', model.lieu);
  if (text.startsWith('Dates réelles')) return periodParagraph(element, 'Dates réelles :', model);
  return element;
}

export function fillReportTemplate(xml: string, model: ReportModel): string {
  const bodyStart = xml.indexOf('<w:body>') + '<w:body>'.length;
  const sectionStart = xml.lastIndexOf('<w:sectPr');
  const body = xml.slice(bodyStart, sectionStart);
  const filledBody = body.replace(TOP_LEVEL_ELEMENT, (element) => fillElement(element, model));
  return xml.slice(0, bodyStart) + filledBody + xml.slice(sectionStart);
}
