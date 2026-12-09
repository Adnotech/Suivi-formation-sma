const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const PAGE_BREAK = '<!--page-break-->';
const DEFAULT_INDENT_TWIPS = 360;
const ATTENDANCE_NAME_HEADER = 'Nom et prénom de l’apprenant';
const ATTENDANCE_NAME_COLUMN = 1;
const ATTENDANCE_NAME_SHRINK = 0.2;

const ALIGNMENTS: Record<string, string> = {
  left: 'left',
  start: 'left',
  center: 'center',
  right: 'right',
  end: 'right',
  both: 'justify',
  distribute: 'justify',
};

type Context = { styles: Document; logoSrc: string };

type PlacedCell = {
  tc: Element;
  col: number;
  span: number;
  vMerge: 'restart' | 'continue' | undefined;
};

type TableLayout = {
  grid: number[];
  total: number;
  rows: PlacedCell[][];
  tblBorders: Element | undefined;
};

export function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function wordBodyToHtml(documentXml: string, stylesXml: string, logoSrc: string): string {
  const context: Context = { styles: parseXml(stylesXml), logoSrc };
  const body = parseXml(documentXml).getElementsByTagNameNS(W_NS, 'body')[0];
  if (!body) throw new Error('Modèle de compte rendu invalide');
  return children(body)
    .map((block) => {
      if (block.localName === 'p') return paragraphHtml(block, context);
      if (block.localName === 'tbl') return tableHtml(block, context);
      return '';
    })
    .join('');
}

function parseXml(xml: string): Document {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length > 0) throw new Error('Modèle de compte rendu invalide');
  return doc;
}

function children(parent: Element, name?: string): Element[] {
  return Array.from(parent.children).filter(
    (child) => child.namespaceURI === W_NS && (name === undefined || child.localName === name)
  );
}

function child(parent: Element | undefined, name: string): Element | undefined {
  return parent ? children(parent, name)[0] : undefined;
}

function attr(element: Element | undefined, name: string): string | undefined {
  return element?.getAttributeNS(W_NS, name) ?? undefined;
}

function twipsToPt(twips: number): number {
  return twips / 20;
}

function isOn(element: Element | undefined): boolean {
  if (!element) return false;
  return !['0', 'false', 'off'].includes(attr(element, 'val') ?? 'true');
}

function colorOf(value: string | undefined): string | undefined {
  return value && value !== 'auto' ? `#${value}` : undefined;
}

function borderCss(element: Element | undefined): string | undefined {
  const value = attr(element, 'val');
  if (!element || value === undefined || value === 'none' || value === 'nil') return undefined;
  const width = Math.max(0.5, Number(attr(element, 'sz') ?? 4) / 8);
  return `${width}pt solid ${colorOf(attr(element, 'color')) ?? '#000'}`;
}

function runCss(rPr: Element | undefined): string {
  const css: string[] = [];
  if (isOn(child(rPr, 'b'))) css.push('font-weight:bold');
  if (isOn(child(rPr, 'i'))) css.push('font-style:italic');
  if (isOn(child(rPr, 'caps'))) css.push('text-transform:uppercase');
  if (isOn(child(rPr, 'strike'))) css.push('text-decoration:line-through');
  const underline = child(rPr, 'u');
  if (underline && attr(underline, 'val') !== 'none') css.push('text-decoration:underline');
  const size = attr(child(rPr, 'sz'), 'val');
  if (size) css.push(`font-size:${Number(size) / 2}pt`);
  const color = colorOf(attr(child(rPr, 'color'), 'val'));
  if (color) css.push(`color:${color}`);
  const font = attr(child(rPr, 'rFonts'), 'ascii');
  if (font) css.push(`font-family:'${font}',sans-serif`);
  const verticalAlign = attr(child(rPr, 'vertAlign'), 'val');
  if (verticalAlign === 'superscript') css.push('vertical-align:super;font-size:smaller');
  if (verticalAlign === 'subscript') css.push('vertical-align:sub;font-size:smaller');
  return css.join(';');
}

function paragraphCss(pPr: Element | undefined): string {
  const css: string[] = [];
  const align = attr(child(pPr, 'jc'), 'val');
  if (align) css.push(`text-align:${ALIGNMENTS[align] ?? 'left'}`);

  const spacing = child(pPr, 'spacing');
  const before = attr(spacing, 'before');
  const after = attr(spacing, 'after');
  const line = attr(spacing, 'line');
  if (before !== undefined) css.push(`margin-top:${twipsToPt(Number(before))}pt`);
  if (after !== undefined) css.push(`margin-bottom:${twipsToPt(Number(after))}pt`);
  if (line !== undefined) {
    const lineRule = attr(spacing, 'lineRule') ?? 'auto';
    css.push(lineRule === 'auto' ? `line-height:${Number(line) / 240}` : `line-height:${twipsToPt(Number(line))}pt`);
  }

  const ind = child(pPr, 'ind');
  const bullet = child(pPr, 'numPr') !== undefined;
  const left = Number(attr(ind, 'left') ?? (bullet ? DEFAULT_INDENT_TWIPS : 0));
  const right = Number(attr(ind, 'right') ?? 0);
  const hanging = Number(attr(ind, 'hanging') ?? (bullet ? DEFAULT_INDENT_TWIPS : 0));
  const firstLine = Number(attr(ind, 'firstLine') ?? 0);
  if (left) css.push(`margin-left:${twipsToPt(left)}pt`);
  if (right) css.push(`margin-right:${twipsToPt(right)}pt`);
  if (hanging) css.push(`text-indent:${twipsToPt(-hanging)}pt`);
  else if (firstLine) css.push(`text-indent:${twipsToPt(firstLine)}pt`);

  const borders = child(pPr, 'pBdr');
  for (const side of ['top', 'left', 'bottom', 'right']) {
    const element = child(borders, side);
    const border = borderCss(element);
    if (!border) continue;
    css.push(`border-${side}:${border}`);
    css.push(`padding-${side}:${Number(attr(element, 'space') ?? 0)}pt`);
  }

  if (child(pPr, 'pageBreakBefore')) css.push('page-break-before:always');
  return css.join(';');
}

function bulletHtml(pPr: Element): string {
  const hanging = Number(attr(child(pPr, 'ind'), 'hanging') ?? DEFAULT_INDENT_TWIPS);
  return `<span style="display:inline-block;width:${twipsToPt(hanging)}pt">-</span>`;
}

function paragraphTag(css: string, inner: string): string {
  return `<p${css ? ` style="${css}"` : ''}>${inner}</p>`;
}

function paragraphHtml(p: Element, context: Context): string {
  const pPr = child(p, 'pPr');
  const css = paragraphCss(pPr);
  const pieces: string[] = [];
  if (child(pPr, 'numPr')) pieces.push(bulletHtml(pPr as Element));

  for (const run of children(p, 'r')) {
    const format = runCss(child(run, 'rPr'));
    for (const item of children(run)) {
      if (item.localName === 'rPr') continue;
      if (item.localName === 'br' && attr(item, 'type') === 'page') {
        pieces.push(PAGE_BREAK);
        continue;
      }
      const html = inlineHtml(item, format, context);
      if (html) pieces.push(html);
    }
  }

  if (pieces.length === 0) {
    return paragraphTag(css, `<span style="${runCss(child(pPr, 'rPr'))}">&nbsp;</span>`);
  }

  const output: string[] = [];
  let line: string[] = [];
  const flush = () => {
    if (line.length > 0) output.push(paragraphTag(css, line.join('')));
    line = [];
  };
  for (const piece of pieces) {
    if (piece === PAGE_BREAK) {
      flush();
      output.push('<div class="page-break"></div>');
    } else {
      line.push(piece);
    }
  }
  flush();
  return output.join('');
}

function inlineHtml(item: Element, format: string, context: Context): string {
  switch (item.localName) {
    case 't':
      return format ? `<span style="${format}">${escapeHtml(item.textContent ?? '')}</span>` : escapeHtml(item.textContent ?? '');
    case 'tab':
      return '<span class="tab"></span>';
    case 'br':
      return '<br>';
    case 'object':
    case 'pict':
    case 'drawing':
      return imageHtml(item, context.logoSrc);
    default:
      return '';
  }
}

function imageHtml(element: Element, logoSrc: string): string {
  const imagedata = element.getElementsByTagNameNS('*', 'imagedata')[0];
  const shape = imagedata?.parentElement;
  if (!shape) return '';
  const size = (shape.getAttribute('style') ?? '').match(/width:\s*([\d.]+pt);\s*height:\s*([\d.]+pt)/);
  const dimensions = size ? `width:${size[1]};height:${size[2]};` : '';
  return `<img src="${logoSrc}" alt="" style="${dimensions}vertical-align:middle">`;
}

function tableStyleBorders(styleId: string | undefined, styles: Document): Element | undefined {
  if (!styleId) return undefined;
  const style = Array.from(styles.getElementsByTagNameNS(W_NS, 'style')).find((el) => attr(el, 'styleId') === styleId);
  return child(child(style, 'tblPr'), 'tblBorders');
}

function placeCells(row: Element): PlacedCell[] {
  let col = 0;
  return children(row, 'tc').map((tc) => {
    const tcPr = child(tc, 'tcPr');
    const span = Number(attr(child(tcPr, 'gridSpan'), 'val') ?? 1);
    const merge = child(tcPr, 'vMerge');
    const vMerge = merge === undefined ? undefined : attr(merge, 'val') === 'restart' ? 'restart' : 'continue';
    const placed: PlacedCell = { tc, col, span, vMerge };
    col += span;
    return placed;
  });
}

function rowSpanFrom(rows: PlacedCell[][], rowIndex: number, col: number): number {
  let span = 1;
  for (let next = rowIndex + 1; next < rows.length; next++) {
    const cell = rows[next].find((candidate) => candidate.col === col);
    if (!cell || cell.vMerge !== 'continue') break;
    span++;
  }
  return span;
}

function edgeBorder(tcPr: Element | undefined, tblBorders: Element | undefined, edge: 'top' | 'bottom' | 'left' | 'right', outer: boolean): string {
  const inside = edge === 'top' || edge === 'bottom' ? 'insideH' : 'insideV';
  const grid = borderCss(child(tblBorders, outer ? edge : inside));
  return borderCss(child(child(tcPr, 'tcBorders'), edge)) ?? grid ?? 'none';
}

function percentOf(part: number, total: number): number {
  return total > 0 ? (part / total) * 100 : 0;
}

function verticalAlign(value: string | undefined): string {
  if (value === 'center') return 'middle';
  if (value === 'bottom') return 'bottom';
  return 'top';
}

function cellHtml(cell: PlacedCell, rowIndex: number, layout: TableLayout, context: Context): string {
  const { grid, rows, tblBorders } = layout;
  const tcPr = child(cell.tc, 'tcPr');
  const rowSpan = cell.vMerge === 'restart' ? rowSpanFrom(rows, rowIndex, cell.col) : 1;
  const gridWidth = grid.slice(cell.col, cell.col + cell.span).reduce((sum, width) => sum + width, 0);
  const lastRow = rowIndex + rowSpan - 1 === rows.length - 1;
  const lastCol = cell.col + cell.span === grid.length;

  const css = [
    `width:${percentOf(gridWidth, layout.total)}%`,
    'padding:0 5.4pt',
    `border-top:${edgeBorder(tcPr, tblBorders, 'top', rowIndex === 0)}`,
    `border-bottom:${edgeBorder(tcPr, tblBorders, 'bottom', lastRow)}`,
    `border-left:${edgeBorder(tcPr, tblBorders, 'left', cell.col === 0)}`,
    `border-right:${edgeBorder(tcPr, tblBorders, 'right', lastCol)}`,
    `vertical-align:${verticalAlign(attr(child(tcPr, 'vAlign'), 'val'))}`,
  ];
  const fill = attr(child(tcPr, 'shd'), 'fill');
  if (fill && fill !== 'auto') css.push(`background-color:#${fill}`);

  const attributes = [
    cell.span > 1 ? ` colspan="${cell.span}"` : '',
    rowSpan > 1 ? ` rowspan="${rowSpan}"` : '',
  ].join('');
  const content = children(cell.tc, 'p')
    .map((p) => paragraphHtml(p, context))
    .join('');
  return `<td${attributes} style="${css.join(';')}">${content}</td>`;
}

function attendanceGrid(tbl: Element, grid: number[]): number[] {
  if (!tbl.textContent?.includes(ATTENDANCE_NAME_HEADER)) return grid;
  const nameWidth = grid[ATTENDANCE_NAME_COLUMN];
  if (nameWidth === undefined) return grid;
  const freed = nameWidth * ATTENDANCE_NAME_SHRINK;
  const othersWidth = grid.reduce((sum, width, index) => (index === ATTENDANCE_NAME_COLUMN ? sum : sum + width), 0);
  return grid.map((width, index) =>
    index === ATTENDANCE_NAME_COLUMN ? width - freed : width + (freed * width) / othersWidth
  );
}

function tableHtml(tbl: Element, context: Context): string {
  const tblPr = child(tbl, 'tblPr');
  const tblBorders =
    child(tblPr, 'tblBorders') ?? tableStyleBorders(attr(child(tblPr, 'tblStyle'), 'val'), context.styles);
  const gridElement = child(tbl, 'tblGrid');
  const gridWidths = gridElement ? children(gridElement, 'gridCol').map((col) => twipsToPt(Number(attr(col, 'w') ?? 0))) : [];
  const grid = attendanceGrid(tbl, gridWidths);
  const rows = children(tbl, 'tr').map(placeCells);
  const total = grid.reduce((sum, value) => sum + value, 0);
  const layout: TableLayout = { grid, total, rows, tblBorders };

  const bodyRows = children(tbl, 'tr').map((row, rowIndex) => {
    const height = attr(child(child(row, 'trPr'), 'trHeight'), 'val');
    const style = height ? ` style="height:${twipsToPt(Number(height))}pt"` : '';
    const cells = rows[rowIndex]
      .filter((cell) => cell.vMerge !== 'continue')
      .map((cell) => cellHtml(cell, rowIndex, layout, context))
      .join('');
    return `<tr${style}>${cells}</tr>`;
  });

  const cols = grid.map((value) => `<col style="width:${percentOf(value, total)}%">`).join('');
  return `<table style="border-collapse:collapse;table-layout:fixed;width:100%"><colgroup>${cols}</colgroup><tbody>${bodyRows.join('')}</tbody></table>`;
}
