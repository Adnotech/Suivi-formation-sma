import { loadReportPackage } from '@/lib/report/buildReportDocx';
import { escapeHtml, wordBodyToHtml } from '@/lib/report/wordBodyToHtml';
import type { ReportModel } from '@/lib/report/reportModel';

// The template's own logo is an EMF picture that browsers cannot draw; this PNG is extracted from that same picture.
const LOGO_SRC = `${import.meta.env.BASE_URL}templates/logo-sonatrach.png`;

const PAGE_CSS = `
  @page { size: A4; margin: 14.2pt 70.85pt 21.3pt 70.85pt; }
  body { margin: 0; font-family: Calibri, Carlito, Arial, sans-serif; font-size: 11pt; line-height: 1.08; color: #000; }
  p { margin: 0 0 8pt; }
  td p { margin: 0; line-height: 1; }
  img { max-width: 100%; }
  .tab { display: inline-block; }
  .page-break { break-after: page; page-break-after: always; }
`;

const PRINT_SCRIPT = `
  window.addEventListener('load', function () {
    document.querySelectorAll('.tab').forEach(function (tab) {
      var paragraph = tab.closest('p');
      var origin = paragraph.getBoundingClientRect().left;
      var x = tab.getBoundingClientRect().left - origin;
      var stop = (Math.floor(x / 48) + 1) * 48;
      tab.style.width = (stop - x) + 'px';
    });
  });
`;

export async function buildReportHtml(model: ReportModel): Promise<string> {
  const { documentXml, stylesXml } = await loadReportPackage(model);
  const body = wordBodyToHtml(documentXml, stylesXml, LOGO_SRC);

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<title>Compte rendu de session - ${escapeHtml(model.intitule)}</title>
<style>${PAGE_CSS}</style>
</head>
<body>${body}<script>${PRINT_SCRIPT}</script></body>
</html>`;
}
