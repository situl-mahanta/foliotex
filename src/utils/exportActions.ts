import JSZip from 'jszip';
import type { CvDocument, LatexBundle } from '../types/cv';
import { sanitizeFilename } from './latexEscape';
import { generateVectorPdfWithMeta } from './pdfExport';

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

export async function downloadTexBundle(cv: CvDocument, bundle: LatexBundle): Promise<void> {
  const baseName = sanitizeFilename(cv.personal.fullName || 'cv', 'cv');
  const zip = new JSZip();
  for (const f of bundle.files) {
    zip.file(f.filename, f.content);
  }
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(zipBlob, `${baseName}-${cv.templateId}-latex.zip`);
}

export function downloadMainTexOnly(cv: CvDocument, mainTex: string): void {
  const baseName = sanitizeFilename(cv.personal.fullName || 'cv', 'cv');
  const blob = new Blob([mainTex], { type: 'application/x-tex;charset=utf-8' });
  triggerBlobDownload(blob, `${baseName}-${cv.templateId}.tex`);
}

export async function downloadPdfFile(
  cv: CvDocument,
  compiledPdfUrl: string | null,
  compiledPageCount?: number | null,
): Promise<{ mode: 'tectonic' | 'vector'; pageCount: number }> {
  const baseName = sanitizeFilename(cv.personal.fullName || 'cv', 'cv');
  if (compiledPdfUrl) {
    const res = await fetch(compiledPdfUrl);
    const blob = await res.blob();
    triggerBlobDownload(blob, `${baseName}-${cv.templateId}.pdf`);
    return { mode: 'tectonic', pageCount: compiledPageCount ?? 1 };
  }
  const { bytes, pageCount } = await generateVectorPdfWithMeta(cv);
  const blob = new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: 'application/pdf',
  });
  triggerBlobDownload(blob, `${baseName}-${cv.templateId}.pdf`);
  return { mode: 'vector', pageCount };
}

export function downloadJsonFile(cv: CvDocument): void {
  const baseName = sanitizeFilename(cv.personal.fullName || 'cv', 'cv');
  const blob = new Blob([JSON.stringify(cv, null, 2)], { type: 'application/json;charset=utf-8' });
  triggerBlobDownload(blob, `${baseName}-cv.json`);
}

/**
 * Opens the LaTeX document directly in Overleaf via its official POST form API.
 * Uses data URIs for companion files so .cls files arrive in Overleaf alongside main.tex.
 */
export function openInOverleaf(bundle: LatexBundle): void {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = 'https://www.overleaf.com/docs';
  form.target = '_blank';
  form.style.display = 'none';

  const addField = (name: string, value: string) => {
    const input = document.createElement('textarea');
    input.name = name;
    input.value = value;
    form.appendChild(input);
  };

  for (const file of bundle.files) {
    if (file.kind === 'readme') continue;
    const encoded = btoa(unescape(encodeURIComponent(file.content)));
    const mime = file.kind === 'tex' ? 'text/x-tex' : 'text/plain';
    addField('encoded_snip[]', `data:${mime};base64,${encoded}`);
    addField('snip_name[]', file.filename);
  }

  document.body.appendChild(form);
  form.submit();
  form.remove();
}
