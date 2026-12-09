import JSZip from 'jszip';
import type { ReportModel } from '@/lib/report/reportModel';
import { fillReportTemplate } from '@/lib/report/reportTemplateXml';

const TEMPLATE_PATH = 'templates/Compte-rendu_de_session_PM_Maintentence_pour_non_maintencier.docx';
const DOCUMENT_PATH = 'word/document.xml';
const STYLES_PATH = 'word/styles.xml';

async function loadTemplate(): Promise<JSZip> {
  const response = await fetch(`${import.meta.env.BASE_URL}${TEMPLATE_PATH}`);
  if (!response.ok) throw new Error('Modèle de compte rendu introuvable');
  return JSZip.loadAsync(await response.arrayBuffer());
}

export async function loadReportPackage(model: ReportModel): Promise<{ zip: JSZip; documentXml: string; stylesXml: string }> {
  const zip = await loadTemplate();
  const documentFile = zip.file(DOCUMENT_PATH);
  const stylesFile = zip.file(STYLES_PATH);
  if (!documentFile || !stylesFile) throw new Error('Modèle de compte rendu invalide');
  const documentXml = fillReportTemplate(await documentFile.async('string'), model);
  return { zip, documentXml, stylesXml: await stylesFile.async('string') };
}

export async function buildReportDocx(model: ReportModel): Promise<Blob> {
  const { zip, documentXml } = await loadReportPackage(model);
  zip.file(DOCUMENT_PATH, documentXml);
  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}
