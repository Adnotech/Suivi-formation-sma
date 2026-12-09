import { buildReportDocx } from '@/lib/report/buildReportDocx';
import type { ReportModel } from '@/lib/report/reportModel';

function reportFileName(model: ReportModel, extension: string): string {
  const safeName = model.intitule.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '_');
  return `Compte-rendu_${safeName}_${model.dateDebut.replace(/\//g, '-')}.${extension}`;
}

export async function downloadReportDocx(model: ReportModel): Promise<void> {
  const blob = await buildReportDocx(model);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = reportFileName(model, 'docx');
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function printReportHtml(html: string): void {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  frame.onload = () => {
    frame.contentWindow?.print();
    setTimeout(() => frame.remove(), 1000);
  };
  frame.srcdoc = html;
  document.body.appendChild(frame);
}
