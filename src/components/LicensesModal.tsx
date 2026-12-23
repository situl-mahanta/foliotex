import { AlertTriangle, Ban, ExternalLink, X } from 'lucide-react';
import { REJECTED_TEMPLATES, TEMPLATES } from '../data/templates';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function LicensesModal({ open, onClose }: Props) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="licenses-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[86vh] overflow-y-auto panel-scroll rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 id="licenses-title" className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Template Licenses, Engines & Audit Log
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              All {TEMPLATES.length} included templates permit web-app reuse with attribution. Modified standalone class files are renamed per LPPL v1.3c guidelines, and all templates use original sample data (Maya Chen).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close licenses dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Accepted templates */}
        <div className="mt-5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
            Included Templates ({TEMPLATES.length})
          </h3>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {TEMPLATES.map((tpl) => (
              <div key={tpl.id} className="py-3.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {tpl.name}
                  </h4>
                  <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                    {tpl.licenseName} · {tpl.engine}
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  <span>Author: {tpl.author}</span>
                  <span aria-hidden="true">·</span>
                  <span>{tpl.originalRepo}</span>
                  <span aria-hidden="true">·</span>
                  <span>{tpl.layout === 'two-column' ? 'Two-column' : 'One-column'}</span>
                  {tpl.clsFilename && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[11px]">{tpl.clsFilename}</span>
                    </>
                  )}
                  {tpl.atsRisk === 'high' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                        <AlertTriangle className="w-3 h-3 shrink-0" />
                        Higher ATS risk
                      </span>
                    </>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {tpl.licenseNotice}
                </p>
                {tpl.separateContentTerms && (
                  <p className="mt-1 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                    Separate terms: {tpl.separateContentTerms}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-4 text-xs">
                  <a
                    href={tpl.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300 hover:underline"
                  >
                    Source URL <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href={tpl.licenseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300 hover:underline"
                  >
                    License text <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Rejected templates */}
        <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 mb-2">
            <Ban className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Rejected Templates & Excluded Assets ({REJECTED_TEMPLATES.length})
            </h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">
            The following templates or sample files were reviewed and excluded from FolioTeX due to licensing restrictions, missing licenses, author PII, or severe ATS extraction risk.
          </p>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {REJECTED_TEMPLATES.map((item) => (
              <div key={item.name} className="py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {item.name}
                  </h4>
                  <span className="text-xs font-medium text-red-700 dark:text-red-400">
                    {item.license}
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Author: {item.author}
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.reason}
                </p>
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-400 hover:underline"
                >
                  Reference <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-semibold rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
