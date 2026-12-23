import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileDown,
  FileText,
  Loader2,
  Minimize2,
  RefreshCw,
} from 'lucide-react';
import { useCvStore } from '../store/useCvStore';
import { generateLatexBundle } from '../latex/generators';
import {
  copyToClipboard,
  downloadPdfFile,
  downloadTexBundle,
  openInOverleaf,
} from '../utils/exportActions';
import { CvDocumentSheet } from './CvDocumentSheet';

/**
 * Lightweight, XSS-safe LaTeX syntax highlighter using pure React nodes.
 */
function LatexCodeLine({ line }: { line: string }) {
  const commentIdx = (() => {
    for (let i = 0; i < line.length; i++) {
      if (line[i] === '%' && (i === 0 || line[i - 1] !== '\\')) return i;
    }
    return -1;
  })();

  const codePart = commentIdx === -1 ? line : line.slice(0, commentIdx);
  const commentPart = commentIdx === -1 ? '' : line.slice(commentIdx);

  const tokens = codePart.split(/(\\[a-zA-Z@]+|\\[{}$%&#_~^]|[{}])/g);

  return (
    <>
      {tokens.map((tok, idx) => {
        if (!tok) return null;
        if (/^\\[a-zA-Z@]+$/.test(tok)) {
          return (
            <span key={idx} className="text-indigo-700 dark:text-indigo-300 font-medium">
              {tok}
            </span>
          );
        }
        if (/^\\[{}$%&#_~^]$/.test(tok)) {
          return (
            <span key={idx} className="text-amber-700 dark:text-amber-300">
              {tok}
            </span>
          );
        }
        if (tok === '{' || tok === '}') {
          return (
            <span key={idx} className="text-slate-400 dark:text-slate-500">
              {tok}
            </span>
          );
        }
        return <span key={idx}>{tok}</span>;
      })}
      {commentPart && (
        <span className="text-slate-400 dark:text-slate-500 italic">{commentPart}</span>
      )}
    </>
  );
}

function BibtexCodeLine({ line }: { line: string }) {
  if (line.trim().startsWith('%')) {
    return <span className="text-slate-400 dark:text-slate-500 italic">{line}</span>;
  }
  const entryMatch = line.match(/^(@[a-zA-Z]+)(\{)([^,]+)(,)?$/);
  if (entryMatch) {
    return (
      <>
        <span className="text-indigo-700 dark:text-indigo-300 font-semibold">{entryMatch[1]}</span>
        <span className="text-slate-400">{entryMatch[2]}</span>
        <span className="text-amber-700 dark:text-amber-300">{entryMatch[3]}</span>
        {entryMatch[4] && <span className="text-slate-400">{entryMatch[4]}</span>}
      </>
    );
  }
  const fieldMatch = line.match(/^(\s*)([a-zA-Z_-]+)(\s*=\s*)(.*)$/);
  if (fieldMatch) {
    return (
      <>
        <span>{fieldMatch[1]}</span>
        <span className="text-emerald-700 dark:text-emerald-400 font-medium">{fieldMatch[2]}</span>
        <span className="text-slate-400">{fieldMatch[3]}</span>
        <span>{fieldMatch[4]}</span>
      </>
    );
  }
  return <>{line}</>;
}

export function RightPanel() {
  const cv = useCvStore((s) => s.cv);
  const rightTab = useCvStore((s) => s.rightTab);
  const setRightTab = useCvStore((s) => s.setRightTab);
  const compileStatus = useCvStore((s) => s.compileStatus);
  const fitToOnePage = useCvStore((s) => s.fitToOnePage);
  const showToast = useCvStore((s) => s.showToast);

  const isResume = (cv.documentType ?? 'resume') === 'resume';
  const bundle = useMemo(() => generateLatexBundle(cv), [cv]);
  const [activeFilename, setActiveFilename] = useState<string>('main.tex');
  const [copied, setCopied] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Tectonic live compile state (used when compileStatus.available === true)
  const [compiling, setCompiling] = useState(false);
  const [compileError, setCompileError] = useState<string | null>(null);
  const [compileLog, setCompileLog] = useState<string | null>(null);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [compiledPageCount, setCompiledPageCount] = useState<number | null>(null);
  const [sheetOverflow, setSheetOverflow] = useState({ actualPages: 1, overflows: false });
  const handleOverflowChange = useCallback(
    (info: { actualPages: number; overflows: boolean }) => {
      setSheetOverflow((prev) =>
        prev.actualPages === info.actualPages && prev.overflows === info.overflows
          ? prev
          : { actualPages: info.actualPages, overflows: info.overflows },
      );
    },
    [],
  );

  // Scale preview paper cleanly to fit container width
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.72);

  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;
    const update = () => {
      const available = Math.max(280, el.clientWidth - 32);
      setScale(Math.min(1, Number((available / 680).toFixed(3))));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [rightTab]);

  // Keep activeFilename valid when switching templates
  useEffect(() => {
    if (!bundle.files.some((f) => f.filename === activeFilename)) {
      setActiveFilename('main.tex');
    }
  }, [bundle.files, activeFilename]);

  // Cleanup blob URLs
  useEffect(() => {
    return () => {
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
    };
  }, [pdfBlobUrl]);

  // Debounced backend Tectonic compilation when binary is available
  useEffect(() => {
    if (!compileStatus.available) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setCompiling(true);
      setCompileError(null);
      setCompileLog(null);
      try {
        const res = await fetch('/api/compile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            mainTex: bundle.mainTex,
            auxFiles: bundle.files
              .filter((f) => f.kind === 'cls' || f.kind === 'bib')
              .map((f) => ({ filename: f.filename, content: f.content })),
          }),
        });

        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { message?: string; log?: string };
          setCompileError(data.message || 'Compilation failed.');
          if (data.log) setCompileLog(data.log);
          return;
        }

        const pageCountHdr = Number(res.headers.get('X-PDF-Page-Count'));
        setCompiledPageCount(Number.isFinite(pageCountHdr) && pageCountHdr > 0 ? pageCountHdr : null);
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        setPdfBlobUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setCompileError('Could not reach the LaTeX compile server.');
        }
      } finally {
        setCompiling(false);
      }
    }, 800);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [bundle, compileStatus.available]);

  const activeFile = bundle.files.find((f) => f.filename === activeFilename) ?? bundle.files[0];

  const handleCopy = async () => {
    const ok = await copyToClipboard(activeFile.content);
    if (ok) {
      setCopied(true);
      showToast(`Copied ${activeFile.filename}`);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownloadTex = async () => {
    await downloadTexBundle(cv, bundle);
    showToast(bundle.template.clsFilename ? 'Downloaded .tex + .cls ZIP' : 'Downloaded .tex + license ZIP');
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const { mode, pageCount } = await downloadPdfFile(
        cv,
        compileStatus.available ? pdfBlobUrl : null,
        compiledPageCount,
      );
      if (isResume && pageCount > 1) {
        showToast(`Warning: Downloaded PDF is ${pageCount} pages (exceeds 1-page resume rule)`);
      } else {
        showToast(
          mode === 'tectonic'
            ? `Downloaded Tectonic PDF (${pageCount}p)`
            : `Downloaded vector PDF (${pageCount}p)`,
        );
      }
    } catch {
      showToast('PDF export failed — try Download .tex or Open in Overleaf');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleOpenOverleaf = () => {
    openInOverleaf(bundle);
    showToast('Opening project in Overleaf...');
  };

  const handleManualCompile = async () => {
    if (!compileStatus.available) return;
    setCompiling(true);
    setCompileError(null);
    setCompileLog(null);
    try {
      const res = await fetch('/api/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mainTex: bundle.mainTex,
          auxFiles: bundle.files
            .filter((f) => f.kind === 'cls' || f.kind === 'bib')
            .map((f) => ({ filename: f.filename, content: f.content })),
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { message?: string; log?: string };
        setCompileError(data.message || 'Compilation failed.');
        if (data.log) setCompileLog(data.log);
        return;
      }
      const pageCountHdr = Number(res.headers.get('X-PDF-Page-Count'));
      setCompiledPageCount(Number.isFinite(pageCountHdr) && pageCountHdr > 0 ? pageCountHdr : null);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setPdfBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      showToast('Compiled with Tectonic');
    } catch {
      setCompileError('Could not reach the compile server.');
    } finally {
      setCompiling(false);
    }
  };

  const activePageCount =
    compileStatus.available && compiledPageCount ? compiledPageCount : sheetOverflow.actualPages;
  const resumeOverflows = isResume && activePageCount > 1;

  return (
    <section
      aria-label="PDF preview and LaTeX code"
      className="h-full flex flex-col bg-slate-50 dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 min-w-0"
    >
      {/* Top Tabs + Export Actions */}
      <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div
          role="tablist"
          aria-label="Output view"
          className="flex items-center gap-1 p-0.5 rounded-md bg-slate-100 dark:bg-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={rightTab === 'preview'}
            onClick={() => setRightTab('preview')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              rightTab === 'preview'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            PDF preview
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={rightTab === 'latex'}
            onClick={() => setRightTab('latex')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              rightTab === 'latex'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            LaTeX code
          </button>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy code'}
          </button>

          <button
            type="button"
            onClick={handleDownloadTex}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            title={bundle.template.clsFilename ? `Downloads main.tex, ${bundle.template.clsFilename}, and license` : 'Downloads main.tex and license'}
          >
            <FileDown className="w-3.5 h-3.5" />
            Download .tex
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {downloadingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            Download PDF
          </button>

          <button
            type="button"
            onClick={handleOpenOverleaf}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Overleaf
          </button>
        </div>
      </div>

      {/* Content Area */}
      {rightTab === 'preview' ? (
        <div
          ref={previewContainerRef}
          className="flex-1 overflow-y-auto overflow-x-hidden panel-scroll bg-slate-200/70 dark:bg-slate-900/90 p-4"
        >
          {/* Meta line */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {bundle.template.name}
              </span>
              <span aria-hidden="true">·</span>
              <span>{bundle.template.engine}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {cv.style.pageSize === 'a4' ? 'A4' : 'US Letter'} · {activePageCount}{' '}
                {activePageCount === 1 ? 'page' : 'pages'}
              </span>
              {bundle.template.atsRisk === 'high' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-700 dark:text-amber-400 font-medium">
                    Higher ATS risk
                  </span>
                </>
              )}
              {resumeOverflows && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-700 dark:text-amber-400 font-medium">
                    Exceeds 1-page resume rule
                  </span>
                </>
              )}
            </div>

            {compileStatus.available ? (
              <button
                type="button"
                onClick={handleManualCompile}
                disabled={compiling}
                className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${compiling ? 'animate-spin' : ''}`} />
                {compiling ? 'Compiling...' : 'Recompile Tectonic'}
              </button>
            ) : (
              <span>Live sheet preview (Tectonic unavailable on host)</span>
            )}
          </div>

          {resumeOverflows && (
            <div className="mb-3 px-3 py-2 rounded-md border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 flex items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
              <div className="flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>Resume is {activePageCount} pages. Tighten layout or hide lower-priority sections.</span>
              </div>
              <button
                type="button"
                onClick={fitToOnePage}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded bg-amber-900 text-white dark:bg-amber-400 dark:text-stone-950 cursor-pointer shrink-0"
              >
                <Minimize2 className="w-3 h-3" />
                Fit to page
              </button>
            </div>
          )}

          {compileStatus.available && compileError && (
            <div className="mb-3 p-3 rounded-md border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-xs text-red-800 dark:text-red-200">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {compileError}
              </div>
              {compileLog && (
                <pre className="mt-2 max-h-32 overflow-auto font-mono text-[11px] whitespace-pre-wrap text-red-700 dark:text-red-300">
                  {compileLog}
                </pre>
              )}
            </div>
          )}

          {compileStatus.available && pdfBlobUrl ? (
            <iframe
              title="Compiled LaTeX PDF preview"
              src={pdfBlobUrl}
              className="w-full h-[78vh] rounded-md border border-slate-300 dark:border-slate-700 bg-white"
            />
          ) : (
            <div
              className="flex justify-center origin-top"
              style={{
                width: '100%',
              }}
            >
              <div
                style={{
                  transform: `scale(${scale})`,
                  transformOrigin: 'top center',
                  width: '680px',
                  flexShrink: 0,
                  marginBottom: `${Math.round((scale - 1) * 880)}px`,
                }}
              >
                <CvDocumentSheet
                  id="cv-print-root"
                  cv={cv}
                  onOverflowChange={handleOverflowChange}
                />
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-slate-950">
          {/* File tabs */}
          <div className="px-3 py-1.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1 overflow-x-auto bg-slate-50 dark:bg-slate-900 shrink-0">
            {bundle.files.map((file) => {
              const active = file.filename === activeFile.filename;
              return (
                <button
                  key={file.filename}
                  type="button"
                  onClick={() => setActiveFilename(file.filename)}
                  className={`px-2.5 py-1 text-[11px] font-mono rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-slate-200 dark:border-slate-700 font-medium'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {file.filename}
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-auto panel-scroll p-3">
            <pre className="text-[11.5px] leading-5 font-mono text-slate-800 dark:text-slate-200 whitespace-pre">
              {activeFile.content.split('\n').map((line, i) => (
                <div key={i} className="flex">
                  <span className="w-9 pr-3 text-right select-none text-slate-400 dark:text-slate-600 tabular-nums shrink-0">
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    {activeFile.kind === 'tex' || activeFile.kind === 'cls' ? (
                      <LatexCodeLine line={line} />
                    ) : activeFile.kind === 'bib' ? (
                      <BibtexCodeLine line={line} />
                    ) : (
                      line
                    )}
                  </span>
                </div>
              ))}
            </pre>
          </div>
        </div>
      )}
    </section>
  );
}
