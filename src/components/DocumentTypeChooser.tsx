import { ArrowRight, BookOpen, FileText, FlaskConical, Moon, ShieldCheck, Sun } from 'lucide-react';
import type { DocumentType } from '../types/cv';
import { SCIENTIST_SAMPLES } from '../data/scientistSamples';
import { useCvStore } from '../store/useCvStore';

export function DocumentTypeChooser() {
  const setDocumentType = useCvStore((s) => s.setDocumentType);
  const loadScientistSample = useCvStore((s) => s.loadScientistSample);
  const darkMode = useCvStore((s) => s.darkMode);
  const toggleDarkMode = useCvStore((s) => s.toggleDarkMode);

  const choose = (type: DocumentType) => {
    setDocumentType(type, true);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-stone-900 dark:bg-[#111318] dark:text-stone-100 flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-stone-200 dark:border-stone-800 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-md bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900 flex items-center justify-center font-serif text-lg font-bold">
              F
            </div>
            <div>
              <div className="font-serif text-lg font-semibold leading-none tracking-tight">FolioTeX</div>
              <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                Drag-and-drop LaTeX CV &amp; Resume Studio
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleDarkMode}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            aria-label="Toggle dark mode"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{darkMode ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </header>

      {/* Main Choice */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-12 md:py-16">
        <div className="max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-widest text-amber-800 dark:text-amber-400 mb-3">
            Step 1 of 2 · Choose your format
          </p>
          <h1 className="font-serif text-3xl md:text-4xl font-semibold tracking-tight leading-tight text-stone-900 dark:text-stone-50">
            What kind of document are you building?
          </h1>
          <p className="mt-3 text-sm md:text-base text-stone-600 dark:text-stone-400 leading-relaxed">
            Your choice sets the page rules, recommended templates, and section catalog. You can switch anytime inside the editor without losing content.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Option 1: Resume */}
          <button
            type="button"
            data-testid="choose-resume"
            onClick={() => choose('resume')}
            className="group text-left rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#171A21] p-6 hover:border-stone-900 dark:hover:border-stone-300 transition-all shadow-sm hover:shadow-md flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-4">
                <div className="h-11 w-11 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-900 dark:text-stone-100 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                  Strictly 1 page · A4 or Letter
                </span>
              </div>
              <h2 className="mt-5 font-serif text-2xl font-semibold text-stone-900 dark:text-stone-50">
                Resume
              </h2>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                Focused one-page profile for industry, engineering, business, or research scientist roles. Enforces the One-Page Rule with overflow warnings and non-destructive Fit to Page.
              </p>
              <div className="mt-4 pt-4 border-t border-stone-100 dark:border-stone-800 space-y-1.5 text-xs text-stone-600 dark:text-stone-400">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span>Checks compiled PDF page count automatically</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span>Fit to Page tightens spacing &amp; margins, never below 10pt</span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between text-sm font-medium text-stone-900 dark:text-stone-100">
              <span>Start with a Resume</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </div>
          </button>

          {/* Option 2: Scientist / Academic CV */}
          <button
            type="button"
            data-testid="choose-academic-cv"
            onClick={() => choose('academic-cv')}
            className="group text-left rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#171A21] p-6 hover:border-amber-800 dark:hover:border-amber-400 transition-all shadow-sm hover:shadow-md flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-4">
                <div className="h-11 w-11 rounded-md bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-300 flex items-center justify-center">
                  <FlaskConical className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-medium text-amber-800 dark:text-amber-400">
                  Multi-page allowed
                </span>
              </div>
              <h2 className="mt-5 font-serif text-2xl font-semibold text-stone-900 dark:text-stone-50">
                Scientist / Academic CV
              </h2>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                Comprehensive multi-page dossier for PhD candidates, postdocs, faculty, and R&amp;D scientists. Includes 16 academic sections and BibTeX, DOI, or ORCID publication imports.
              </p>
              <div className="mt-4 pt-4 border-t border-stone-100 dark:border-stone-800 space-y-1.5 text-xs text-stone-600 dark:text-stone-400">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-3.5 h-3.5 text-amber-800 dark:text-amber-400 shrink-0" />
                  <span>Groups publications by type, sorts by year &amp; highlights your name</span>
                </div>
                <div className="flex items-center gap-2">
                  <BookOpen className="w-3.5 h-3.5 text-amber-800 dark:text-amber-400 shrink-0" />
                  <span>Exports references.bib alongside main.tex and .cls files</span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between text-sm font-medium text-amber-900 dark:text-amber-300">
              <span>Start with an Academic CV</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </div>
          </button>
        </div>

        {/* Fictional Scientist Quick-Start Samples */}
        <section className="mt-12 pt-8 border-t border-stone-200 dark:border-stone-800">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <h3 className="font-serif text-lg font-semibold text-stone-900 dark:text-stone-100">
              Or jump straight into a fictional scientist example
            </h3>
            <span className="text-xs text-stone-500 dark:text-stone-400">
              4 personas · Academic CV &amp; 1-page Resume each
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {(['phd-student', 'postdoc', 'faculty', 'industry-scientist'] as const).map((personaId) => {
              const pair = SCIENTIST_SAMPLES.filter((s) => s.personaId === personaId);
              const cvSample = pair.find((s) => s.documentType === 'academic-cv');
              const resumeSample = pair.find((s) => s.documentType === 'resume');
              if (!cvSample || !resumeSample) return null;

              return (
                <div
                  key={personaId}
                  className="rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#171A21] p-3.5 flex flex-col justify-between"
                >
                  <div>
                    <div className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                      {cvSample.personaLabel}
                    </div>
                    <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                      {cvSample.personName}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      data-testid={`quickstart-${cvSample.id}`}
                      onClick={() => loadScientistSample(cvSample.id, true)}
                      className="flex-1 py-1.5 px-2 rounded border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300 font-medium hover:bg-amber-100 dark:hover:bg-amber-950/60 transition-colors"
                    >
                      Academic CV
                    </button>
                    <button
                      type="button"
                      data-testid={`quickstart-${resumeSample.id}`}
                      onClick={() => loadScientistSample(resumeSample.id, true)}
                      className="flex-1 py-1.5 px-2 rounded border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/70 text-stone-800 dark:text-stone-200 font-medium hover:bg-stone-100 dark:hover:bg-stone-700 transition-colors"
                    >
                      1-Page Resume
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
