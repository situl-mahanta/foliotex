import { useEffect, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import {
  BookOpen,
  ChevronLeft,
  Database,
  FileText,
  FlaskConical,
  Moon,
  Redo2,
  Scale,
  Sun,
  Undo2,
  LayoutPanelLeft,
  PencilLine,
  Eye,
  Users,
} from 'lucide-react';
import { useCvStore } from '../store/useCvStore';
import { TEMPLATE_MAP } from '../data/templates';
import { SECTION_CATALOG_MAP } from '../data/sectionCatalog';
import type { ColumnSlot, SectionType } from '../types/cv';
import { SectionsPanel } from './SectionsPanel';
import { CvCanvas } from './CvCanvas';
import { RightPanel } from './RightPanel';

interface Props {
  onOpenLicenses: () => void;
  onOpenJsonModal: () => void;
  onOpenPublications: () => void;
  onOpenSamples: () => void;
}

export function EditorLayout({
  onOpenLicenses,
  onOpenJsonModal,
  onOpenPublications,
  onOpenSamples,
}: Props) {
  const cv = useCvStore((s) => s.cv);
  const pastCount = useCvStore((s) => s.past.length);
  const futureCount = useCvStore((s) => s.future.length);
  const lastSavedAt = useCvStore((s) => s.lastSavedAt);
  const undo = useCvStore((s) => s.undo);
  const redo = useCvStore((s) => s.redo);
  const setView = useCvStore((s) => s.setView);
  const setDocumentType = useCvStore((s) => s.setDocumentType);
  const darkMode = useCvStore((s) => s.darkMode);
  const toggleDarkMode = useCvStore((s) => s.toggleDarkMode);
  const mobileTab = useCvStore((s) => s.mobileTab);
  const setMobileTab = useCvStore((s) => s.setMobileTab);
  const addSection = useCvStore((s) => s.addSection);
  const reorderSectionsById = useCvStore((s) => s.reorderSectionsById);
  const moveSectionColumn = useCvStore((s) => s.moveSectionColumn);
  const documentType = cv.documentType ?? 'resume';
  const pubCount = cv.publications?.length ?? 0;

  const [dragLabel, setDragLabel] = useState<string | null>(null);
  const tpl = TEMPLATE_MAP[cv.templateId];

  // Global Undo / Redo shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (isEditable) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) {
          e.preventDefault();
          redo();
        } else {
          e.preventDefault();
          undo();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragStart = (event: DragStartEvent) => {
    const data = event.active.data.current as
      | { source: 'catalog'; sectionType: Exclude<SectionType, 'personal'> }
      | { source: 'section' }
      | undefined;

    if (data?.source === 'catalog') {
      setDragLabel(SECTION_CATALOG_MAP[data.sectionType]?.label ?? 'Section');
    } else if (data?.source === 'section') {
      const found = cv.sections.find((s) => s.id === String(event.active.id));
      setDragLabel(found?.title ?? 'Section');
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setDragLabel(null);
    const { active, over } = event;
    if (!over) return;

    const activeData = active.data.current as
      | { source: 'catalog'; sectionType: Exclude<SectionType, 'personal'> }
      | { source: 'section'; column: ColumnSlot }
      | undefined;

    const overId = String(over.id);
    const overIsColumn = overId.startsWith('column:');
    const targetColumn: ColumnSlot | undefined = overIsColumn
      ? (overId.replace('column:', '') as ColumnSlot)
      : cv.sections.find((s) => s.id === overId)?.column;

    if (activeData?.source === 'catalog') {
      addSection(activeData.sectionType, tpl.layout === 'two-column' ? targetColumn ?? 'main' : 'main');
      return;
    }

    if (activeData?.source === 'section') {
      const activeId = String(active.id);
      if (overIsColumn && targetColumn) {
        moveSectionColumn(activeId, targetColumn);
        return;
      }
      if (activeId !== overId) {
        const activeSec = cv.sections.find((s) => s.id === activeId);
        const overSec = cv.sections.find((s) => s.id === overId);
        if (activeSec && overSec) {
          if (activeSec.column !== overSec.column && tpl.layout === 'two-column') {
            moveSectionColumn(activeId, overSec.column, overId);
          } else {
            reorderSectionsById(activeId, overId);
          }
        }
      }
    }
  };

  const savedLabel = lastSavedAt
    ? `Saved ${new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    : 'Autosaved';

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Compact Workspace Top Bar */}
      <header className="h-13 shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 sm:px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setView('gallery')}
            className="inline-flex items-center gap-1 text-sm font-display font-bold text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Back to template gallery"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>FolioTeX</span>
          </button>
          <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">/</span>
          <span className="hidden sm:inline text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
            {tpl.name}
          </span>
          <span className="hidden md:inline text-[11px] text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
            {savedLabel}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Document type mode toggle */}
          <button
            type="button"
            data-testid="toggle-doctype-btn"
            onClick={() => setDocumentType(documentType === 'resume' ? 'academic-cv' : 'resume')}
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              documentType === 'academic-cv'
                ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title="Switch between Resume (1-page rule) and Scientist / Academic CV (multi-page)"
          >
            {documentType === 'academic-cv' ? (
              <>
                <FlaskConical className="w-3.5 h-3.5" />
                <span>Academic CV</span>
              </>
            ) : (
              <>
                <FileText className="w-3.5 h-3.5" />
                <span>Resume · 1p</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="open-publications-btn"
            onClick={onOpenPublications}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            title="Import BibTeX, DOI, or ORCID publications"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Publications{pubCount > 0 ? ` (${pubCount})` : ''}</span>
          </button>

          <button
            type="button"
            data-testid="open-samples-btn"
            onClick={onOpenSamples}
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            title="Load one of 8 fictional scientist samples"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Samples</span>
          </button>

          <button
            type="button"
            onClick={undo}
            disabled={pastCount === 0}
            className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            title="Undo (Ctrl/Cmd+Z)"
            aria-label="Undo"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={futureCount === 0}
            className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            title="Redo (Ctrl/Cmd+Shift+Z)"
            aria-label="Redo"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenJsonModal}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="JSON import and export"
          >
            <Database className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">JSON</span>
          </button>

          <button
            type="button"
            onClick={onOpenLicenses}
            className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="Template licenses & credits"
            aria-label="View template licenses"
          >
            <Scale className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleDarkMode}
            className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Tab Switcher (< lg) */}
      <div
        role="tablist"
        aria-label="Editor panels"
        className="lg:hidden grid grid-cols-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0"
      >
        {[
          { id: 'sections' as const, label: 'Sections', icon: LayoutPanelLeft },
          { id: 'editor' as const, label: 'CV Editor', icon: PencilLine },
          { id: 'preview' as const, label: 'Preview', icon: Eye },
        ].map((tab) => {
          const active = mobileTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMobileTab(tab.id)}
              className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                  : 'border-transparent text-slate-600 dark:text-slate-400'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 3-Panel Desktop Workspace / Tabbed Mobile Workspace */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setDragLabel(null)}
      >
        {/* Desktop 3-panel grid */}
        <div className="hidden lg:grid flex-1 min-h-0 grid-cols-[256px_minmax(0,1fr)_minmax(0,44%)]">
          <SectionsPanel onOpenPublications={onOpenPublications} onOpenSamples={onOpenSamples} />
          <CvCanvas onOpenPublications={onOpenPublications} />
          <RightPanel />
        </div>

        {/* Mobile single active tab panel */}
        <div className="lg:hidden flex-1 min-h-0">
          {mobileTab === 'sections' && (
            <SectionsPanel
              onAfterAdd={() => setMobileTab('editor')}
              onOpenPublications={onOpenPublications}
              onOpenSamples={onOpenSamples}
            />
          )}
          {mobileTab === 'editor' && <CvCanvas onOpenPublications={onOpenPublications} />}
          {mobileTab === 'preview' && <RightPanel />}
        </div>

        <DragOverlay>
          {dragLabel ? (
            <div className="px-3 py-2 rounded-md border border-indigo-500 bg-white dark:bg-slate-900 shadow-lg text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              {dragLabel}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
