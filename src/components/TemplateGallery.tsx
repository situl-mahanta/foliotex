import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BookOpen, FileText, FlaskConical, Moon, Sun, ArrowRight, Scale, Upload } from 'lucide-react';
import { REJECTED_TEMPLATES, TEMPLATES, TEMPLATE_FILTERS } from '../data/templates';
import type { TemplateCategory, TemplateId } from '../types/cv';
import { useCvStore } from '../store/useCvStore';
import { TemplateThumbnail } from './TemplateThumbnail';

interface Props {
  onOpenLicenses: () => void;
  onOpenJsonModal: () => void;
  onOpenSamples: () => void;
}

export function TemplateGallery({ onOpenLicenses, onOpenJsonModal, onOpenSamples }: Props) {
  const activeTemplateId = useCvStore((s) => s.cv.templateId);
  const documentType = useCvStore((s) => s.cv.documentType ?? 'resume');
  const setDocumentType = useCvStore((s) => s.setDocumentType);
  const switchTemplate = useCvStore((s) => s.switchTemplate);
  const setView = useCvStore((s) => s.setView);
  const darkMode = useCvStore((s) => s.darkMode);
  const toggleDarkMode = useCvStore((s) => s.toggleDarkMode);

  const [selectedFilter, setSelectedFilter] = useState<'all' | TemplateCategory>(
    documentType === 'academic-cv' ? 'scientist' : 'all',
  );

  useEffect(() => {
    setSelectedFilter(documentType === 'academic-cv' ? 'scientist' : 'all');
  }, [documentType]);

  const filtered = useMemo(() => {
    if (selectedFilter === 'all') return TEMPLATES;
    return TEMPLATES.filter((t) => t.categories.includes(selectedFilter));
  }, [selectedFilter]);

  const handleSelect = (id: TemplateId) => {
    switchTemplate(id, true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Clean 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/90 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
          >
            FolioTeX
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
            <a href="#templates" className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0">
              Templates
            </a>
            <button
              type="button"
              onClick={onOpenSamples}
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Samples
            </button>
            <button
              type="button"
              onClick={onOpenJsonModal}
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Import JSON
            </button>
            <button
              type="button"
              onClick={onOpenLicenses}
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Licenses
            </button>
            <button
              type="button"
              onClick={toggleDarkMode}
              className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setView('editor')}
              className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              <span>Open editor</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        {/* Hero */}
        <section className="max-w-3xl mb-10 sm:mb-12">
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-[1.08] [text-wrap:balance]">
            Drag-and-drop CV builder with live LaTeX output.
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
            Pick an open-source template below. Edit sections, entries, and bullets visually while one structured JSON model powers the preview, automatic LaTeX escaping, and exports.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Document type"
              className="inline-flex items-center p-1 rounded-md bg-slate-200/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            >
              <button
                type="button"
                onClick={() => setDocumentType('resume')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                  documentType === 'resume'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Resume (1-page rule)
              </button>
              <button
                type="button"
                onClick={() => setDocumentType('academic-cv')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                  documentType === 'academic-cv'
                    ? 'bg-white dark:bg-slate-800 text-amber-900 dark:text-amber-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5" />
                Scientist / Academic CV
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenSamples}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Browse 8 scientist samples
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 md:hidden">
            <button
              type="button"
              onClick={onOpenJsonModal}
              className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1.5"
            >
              <Upload className="w-4 h-4" />
              Import JSON
            </button>
            <button
              type="button"
              onClick={onOpenLicenses}
              className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1.5"
            >
              <Scale className="w-4 h-4" />
              Licenses
            </button>
            <button
              type="button"
              onClick={toggleDarkMode}
              className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1.5"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              {darkMode ? 'Light mode' : 'Dark mode'}
            </button>
          </div>
        </section>

        {/* Filter bar */}
        <section id="templates" aria-label="Template gallery">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
            <div
              role="tablist"
              aria-label="Filter templates"
              className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 w-fit"
            >
              {TEMPLATE_FILTERS.map((f) => {
                const active = selectedFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedFilter(f.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {filtered.length} {filtered.length === 1 ? 'template' : 'templates'} · Switching keeps your content
            </div>
          </div>

          {/* Grid */}
          {filtered.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No templates match that filter.
              </p>
              <button
                type="button"
                onClick={() => setSelectedFilter('all')}
                className="mt-3 px-4 py-2 text-xs font-semibold rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
              {filtered.map((tpl) => {
                const isCurrent = activeTemplateId === tpl.id;
                return (
                  <article key={tpl.id} className="group flex flex-col">
                    <button
                      type="button"
                      onClick={() => handleSelect(tpl.id)}
                      className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-md cursor-pointer"
                      aria-label={`Use ${tpl.name} template`}
                    >
                      <div className="rounded-lg bg-slate-200/55 dark:bg-slate-900/90 p-5 border border-slate-200/80 dark:border-slate-800 group-hover:border-indigo-400/70 dark:group-hover:border-indigo-500/60 transition-colors">
                        <TemplateThumbnail template={tpl} />
                      </div>
                    </button>

                    <div className="mt-3.5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span>{tpl.name}</span>
                          {isCurrent && (
                            <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                              Active
                            </span>
                          )}
                        </h2>
                        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span>{tpl.layout === 'two-column' ? 'Two-column' : 'One-column'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{tpl.engine}</span>
                          <span aria-hidden="true">·</span>
                          <span>{tpl.licenseShort}</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{tpl.author}</span>
                        </div>
                        {tpl.atsRisk === 'high' && (
                          <div className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>Higher ATS risk (two-column)</span>
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSelect(tpl.id)}
                        className="px-3.5 py-1.5 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-900 hover:text-white hover:border-slate-900 dark:hover:bg-indigo-500 dark:hover:border-indigo-500 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {isCurrent ? 'Continue' : 'Use template'}
                      </button>
                    </div>

                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {tpl.tagline}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div>
            FolioTeX · {TEMPLATES.length} licensed templates · Original sample data only · Local-first JSON & LaTeX.
          </div>
          <button
            type="button"
            onClick={onOpenLicenses}
            className="underline underline-offset-2 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
          >
            View licenses, engines & {REJECTED_TEMPLATES.length} rejected templates
          </button>
        </div>
      </footer>
    </div>
  );
}
