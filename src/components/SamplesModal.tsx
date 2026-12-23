import { FilePlus2, FileText, FlaskConical, UserRound, X } from 'lucide-react';
import { SCIENTIST_SAMPLES } from '../data/scientistSamples';
import { useCvStore } from '../store/useCvStore';

interface SamplesModalProps {
  open: boolean;
  onClose: () => void;
}

export function SamplesModal({ open, onClose }: SamplesModalProps) {
  const loadScientistSample = useCvStore((s) => s.loadScientistSample);
  const loadSampleData = useCvStore((s) => s.loadSampleData);
  const loadBlankCv = useCvStore((s) => s.loadBlankCv);
  const setView = useCvStore((s) => s.setView);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Load Fictional Sample"
    >
      <div className="bg-white dark:bg-[#171A21] border border-stone-200 dark:border-stone-700 rounded-lg shadow-2xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-stone-200 dark:border-stone-800">
          <div>
            <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Load Sample Profile
            </h2>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">
              All examples use fictional personas — never upstream template authors&apos; personal details.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500"
            aria-label="Close samples modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Scientist Personas (8 samples) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {(['phd-student', 'postdoc', 'faculty', 'industry-scientist'] as const).map((personaId) => {
              const pair = SCIENTIST_SAMPLES.filter((s) => s.personaId === personaId);
              const cvSample = pair.find((s) => s.documentType === 'academic-cv');
              const resumeSample = pair.find((s) => s.documentType === 'resume');
              if (!cvSample || !resumeSample) return null;

              return (
                <div
                  key={personaId}
                  className="rounded-md border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-900/40 p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <FlaskConical className="w-4 h-4 text-amber-800 dark:text-amber-400" />
                      <span className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                        {cvSample.personaLabel}
                      </span>
                    </div>
                    <div className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                      {cvSample.personName}
                    </div>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-2 leading-relaxed">
                      {cvSample.description}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      data-testid={`load-sample-${cvSample.id}`}
                      onClick={() => {
                        loadScientistSample(cvSample.id, true);
                        onClose();
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/70 transition-colors"
                    >
                      <FlaskConical className="w-3.5 h-3.5" />
                      Academic CV
                    </button>
                    <button
                      type="button"
                      data-testid={`load-sample-${resumeSample.id}`}
                      onClick={() => {
                        loadScientistSample(resumeSample.id, true);
                        onClose();
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-700 transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      1-Page Resume
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* General Software Sample + Blank */}
          <div className="pt-4 border-t border-stone-200 dark:border-stone-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                loadSampleData();
                setView('editor');
                onClose();
              }}
              className="flex items-start gap-3 p-3.5 text-left rounded-md border border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800/60 transition-colors"
            >
              <UserRound className="w-4 h-4 text-stone-700 dark:text-stone-300 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                  Software Engineer Resume (Maya Chen)
                </div>
                <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                  General one-page engineering resume sample.
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                loadBlankCv();
                setView('editor');
                onClose();
              }}
              className="flex items-start gap-3 p-3.5 text-left rounded-md border border-dashed border-stone-300 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800/60 transition-colors"
            >
              <FilePlus2 className="w-4 h-4 text-stone-700 dark:text-stone-300 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                  Start Blank Document
                </div>
                <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                  Clear fields and build from scratch with your current format.
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
