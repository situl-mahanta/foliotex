import { useState, useRef, useEffect } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  AlertTriangle,
  ArrowLeftRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Minimize2,
  Plus,
  Trash2,
  User,
} from 'lucide-react';
import { useCvStore } from '../store/useCvStore';
import { TEMPLATE_MAP } from '../data/templates';
import { SECTION_CATALOG_MAP } from '../data/sectionCatalog';
import type { ColumnSlot, CvSection } from '../types/cv';
import { PersonalDetailsEditor, SectionEditorBody } from './SectionEditor';
import { estimatePageFill, getOnePageSuggestions } from '../utils/cvHelpers';

function SectionAddMenu({ section }: { section: CvSection }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const addEntry = useCvStore((s) => s.addEntry);
  const addBullet = useCvStore((s) => s.addBullet);
  const addSkillGroup = useCvStore((s) => s.addSkillGroup);
  const updateEntry = useCvStore((s) => s.updateEntry);
  const selectSection = useCvStore((s) => s.selectSection);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const catalog = SECTION_CATALOG_MAP[section.type];
  const firstEntry = section.entries[0];

  const handleAction = (fn: () => void) => {
    fn();
    selectSection(section.id);
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer whitespace-nowrap"
        aria-expanded={open}
        aria-label={`Add options for ${section.title}`}
      >
        <Plus className="w-3 h-3" />
        Add
      </button>

      {open && (
        <div
          className="absolute right-0 mt-1 w-40 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg py-1 z-30"
          role="menu"
          onClick={(e) => e.stopPropagation()}
        >
          {catalog.mode === 'groups' ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => addSkillGroup(section.id))}
              className="w-full text-left px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              New row
            </button>
          ) : catalog.mode === 'entries' ? (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => handleAction(() => addEntry(section.id))}
                className="w-full text-left px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                New entry
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() =>
                  handleAction(() => {
                    if (firstEntry) addBullet(section.id, firstEntry.id);
                    else addEntry(section.id);
                  })
                }
                className="w-full text-left px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Bullet point
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() =>
                  handleAction(() => {
                    if (firstEntry) updateEntry(section.id, firstEntry.id, { showDate: true });
                    else addEntry(section.id);
                  })
                }
                className="w-full text-left px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Date field
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() =>
                  handleAction(() => {
                    if (firstEntry) updateEntry(section.id, firstEntry.id, { showLink: true });
                    else addEntry(section.id);
                  })
                }
                className="w-full text-left px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Link field
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() =>
                  handleAction(() => {
                    if (firstEntry) updateEntry(section.id, firstEntry.id, { showLocation: true });
                    else addEntry(section.id);
                  })
                }
                className="w-full text-left px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Location field
              </button>
            </>
          ) : (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => {})}
              className="w-full text-left px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Edit summary text
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function SortableSectionCard({
  section,
  isTwoColumn,
  onOpenPublications,
}: {
  section: CvSection;
  isTwoColumn: boolean;
  onOpenPublications?: () => void;
}) {
  const cvPubCount = useCvStore((s) => s.cv.publications?.length ?? 0);
  const selectedSectionId = useCvStore((s) => s.selectedSectionId);
  const selectSection = useCvStore((s) => s.selectSection);
  const duplicateSectionById = useCvStore((s) => s.duplicateSectionById);
  const toggleSectionVisibility = useCvStore((s) => s.toggleSectionVisibility);
  const deleteSection = useCvStore((s) => s.deleteSection);
  const moveSectionColumn = useCvStore((s) => s.moveSectionColumn);

  const isExpanded = selectedSectionId === section.id;

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
    data: { source: 'section', column: section.column },
  });

  const itemCount =
    section.type === 'summary'
      ? section.text?.trim()
        ? '1 paragraph'
        : 'Empty'
      : section.type === 'publications' && cvPubCount > 0
        ? `${cvPubCount} BibTeX`
        : section.type === 'research-interests' && section.text?.trim()
          ? '1 paragraph'
          : section.skillGroups && section.skillGroups.length > 0
            ? `${section.skillGroups.length} ${section.skillGroups.length === 1 ? 'row' : 'rows'}`
            : section.skillGroups
              ? '0 rows'
              : `${section.entries.length} ${section.entries.length === 1 ? 'entry' : 'entries'}`;

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`rounded-lg border transition-colors ${
        isDragging
          ? 'opacity-50 border-indigo-400 shadow-lg'
          : isExpanded
            ? 'border-indigo-400 dark:border-indigo-500 bg-white dark:bg-slate-900 shadow-xs'
            : section.visible
              ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
              : 'border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/60 dark:bg-slate-900/40 opacity-75'
      }`}
    >
      <div
        className={`px-3 py-2.5 ${
          isTwoColumn
            ? 'flex flex-col gap-1.5'
            : 'flex items-center justify-between gap-2'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-grab active:cursor-grabbing shrink-0"
            aria-label={`Drag ${section.title} section`}
          >
            <GripVertical className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => selectSection(isExpanded ? null : section.id)}
            className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer focus:outline-none"
            aria-expanded={isExpanded}
          >
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            )}
            <span className={`text-sm font-semibold truncate ${section.visible ? 'text-slate-900 dark:text-slate-100' : 'text-slate-500 line-through'}`}>
              {section.title}
            </span>
            {!isTwoColumn && (
              <span className="text-[11px] text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                {itemCount}
              </span>
            )}
            {!section.visible && (
              <span className="text-[11px] text-amber-600 dark:text-amber-400 whitespace-nowrap shrink-0">
                Hidden
              </span>
            )}
          </button>
        </div>

        <div className={`flex items-center gap-1 shrink-0 ${isTwoColumn ? 'justify-between pl-6 pt-0.5' : ''}`}>
          {isTwoColumn && (
            <span className="text-[11px] text-slate-400 dark:text-slate-500 whitespace-nowrap tabular-nums mr-1">
              {itemCount}
            </span>
          )}
          <div className="flex items-center gap-0.5 shrink-0">
            <SectionAddMenu section={section} />

            {isTwoColumn && (
              <button
                type="button"
                onClick={() => moveSectionColumn(section.id, section.column === 'side' ? 'main' : 'side')}
                className="p-1.5 rounded text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title={`Move to ${section.column === 'side' ? 'main' : 'sidebar'} column`}
                aria-label={`Move ${section.title} to other column`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => duplicateSectionById(section.id)}
              className="p-1.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Duplicate section"
              aria-label={`Duplicate ${section.title}`}
            >
              <Copy className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => toggleSectionVisibility(section.id)}
              className="p-1.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title={section.visible ? 'Hide section' : 'Show section'}
              aria-label={section.visible ? `Hide ${section.title}` : `Show ${section.title}`}
            >
              {section.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => deleteSection(section.id)}
              className="p-1.5 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
              title="Delete section"
              aria-label={`Delete ${section.title}`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick collapsed preview line */}
      {!isExpanded && section.entries.length > 0 && (
        <div className={`${isTwoColumn ? 'px-3 pl-8' : 'px-9'} pb-2.5 text-xs text-slate-500 dark:text-slate-400 truncate`}>
          {section.entries.map((e) => e.title).filter(Boolean).join(' · ')}
        </div>
      )}
      {!isExpanded && section.entries.length === 0 && section.skillGroups && section.skillGroups.length > 0 && (
        <div className={`${isTwoColumn ? 'px-3 pl-8' : 'px-9'} pb-2.5 text-xs text-slate-500 dark:text-slate-400 truncate`}>
          {section.skillGroups.map((g) => g.items || g.category).filter(Boolean).join(' · ')}
        </div>
      )}

      {section.type === 'publications' && onOpenPublications && (
        <div className={`${isTwoColumn ? 'px-3 pl-8' : 'px-9'} pb-2 flex items-center justify-between gap-2`}>
          <span className="text-[11px] text-amber-800 dark:text-amber-400">
            {cvPubCount > 0
              ? `${cvPubCount} structured publication${cvPubCount === 1 ? '' : 's'} (grouped & sorted)`
              : 'Import BibTeX, DOI, or ORCID to group automatically'}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenPublications();
            }}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-900 dark:text-amber-300 underline underline-offset-2 hover:opacity-80 cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-3 h-3" />
            {cvPubCount > 0 ? 'Manage' : 'Import'}
          </button>
        </div>
      )}

      {isExpanded && (
        <div className="px-3.5 pb-3.5">
          <SectionEditorBody section={section} onOpenPublications={onOpenPublications} />
        </div>
      )}
    </div>
  );
}

function ColumnDropZone({
  column,
  label,
  sections,
  isTwoColumn,
  onOpenPublications,
}: {
  column: ColumnSlot;
  label: string;
  sections: CvSection[];
  isTwoColumn: boolean;
  onOpenPublications?: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `column:${column}`,
    data: { source: 'column', column },
  });

  return (
    <div
      ref={setNodeRef}
      className={`rounded-lg transition-colors min-h-[120px] ${
        isOver
          ? 'bg-indigo-50/70 dark:bg-indigo-950/30 ring-2 ring-indigo-400 ring-dashed p-2'
          : isTwoColumn
            ? 'p-2 bg-slate-100/60 dark:bg-slate-900/35 border border-slate-200/70 dark:border-slate-800/80'
            : ''
      }`}
    >
      {isTwoColumn && (
        <div className="flex items-center justify-between px-1 pb-2 mb-1">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {label}
          </span>
          <span className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
            {sections.length}
          </span>
        </div>
      )}

      <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2.5">
          {sections.length === 0 ? (
            <div className="rounded-md border border-dashed border-slate-300 dark:border-slate-700 py-8 text-center text-xs text-slate-400 dark:text-slate-500">
              Drag a section here from the left panel
            </div>
          ) : (
            sections.map((sec) => (
              <SortableSectionCard
                key={sec.id}
                section={sec}
                isTwoColumn={isTwoColumn}
                onOpenPublications={onOpenPublications}
              />
            ))
          )}
        </div>
      </SortableContext>
    </div>
  );
}

export function CvCanvas({ onOpenPublications }: { onOpenPublications?: () => void }) {
  const cv = useCvStore((s) => s.cv);
  const selectedSectionId = useCvStore((s) => s.selectedSectionId);
  const selectSection = useCvStore((s) => s.selectSection);
  const fitToOnePage = useCvStore((s) => s.fitToOnePage);
  const toggleSectionVisibility = useCvStore((s) => s.toggleSectionVisibility);

  const tpl = TEMPLATE_MAP[cv.templateId];
  const isTwoColumn = tpl.layout === 'two-column';
  const isResume = (cv.documentType ?? 'resume') === 'resume';
  const fill = estimatePageFill(cv);
  const suggestions = isResume && fill.overflowsOnePage ? getOnePageSuggestions(cv) : [];
  const personalOpen = selectedSectionId === 'personal';

  const mainSections = isTwoColumn ? cv.sections.filter((s) => s.column !== 'side') : cv.sections;
  const sideSections = isTwoColumn ? cv.sections.filter((s) => s.column === 'side') : [];

  return (
    <main
      aria-label="CV structure editor"
      className="h-full overflow-y-auto panel-scroll bg-slate-100/75 dark:bg-slate-950 p-4 sm:p-5"
    >
      <div className="max-w-2xl mx-auto space-y-3">
        {/* ONE-PAGE RULE (resumes only) */}
        {isResume && fill.overflowsOnePage && (
          <div
            role="status"
            data-testid="one-page-warning"
            className="rounded-md border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-200 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>
                  One-page rule: Resume is ~<strong className="tabular-nums">{fill.pages} pages</strong> ({Math.round(fill.ratio * 100)}% of 1 page).
                </span>
              </div>
              <button
                type="button"
                data-testid="fit-to-page-btn"
                onClick={fitToOnePage}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded bg-amber-900 text-white dark:bg-amber-400 dark:text-stone-950 hover:opacity-90 cursor-pointer shrink-0"
              >
                <Minimize2 className="w-3 h-3" />
                Fit to page
              </button>
            </div>

            {suggestions.length > 0 && (
              <div className="pt-1.5 border-t border-amber-200/80 dark:border-amber-800/60 space-y-1">
                <div className="text-[11px] text-amber-900/80 dark:text-amber-300/80">
                  Suggestions (Fit to page never deletes content or drops font below 10pt):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {suggestions.map((sug) => (
                    <button
                      key={sug.id}
                      type="button"
                      onClick={() => {
                        if (sug.kind === 'hide-section') toggleSectionVisibility(sug.sectionId);
                        else selectSection(sug.sectionId);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded border border-amber-300 dark:border-amber-700 bg-white/80 dark:bg-stone-900/70 hover:bg-white dark:hover:bg-stone-900 cursor-pointer"
                      title={sug.detail}
                    >
                      {sug.kind === 'hide-section' ? <EyeOff className="w-3 h-3" /> : null}
                      <span>{sug.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Calm multi-page note for Scientist / Academic CV */}
        {!isResume && fill.pages > 1 && (
          <div className="px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 text-[11px] text-slate-600 dark:text-slate-400 flex items-center justify-between">
            <span>Scientist / Academic CV · Multi-page allowed (~{fill.pages} pages)</span>
            <span className="tabular-nums">{cv.publications?.length ?? 0} BibTeX entries</span>
          </div>
        )}

        {/* Personal Details Card */}
        <div
          className={`rounded-lg border transition-colors ${
            personalOpen
              ? 'border-indigo-400 dark:border-indigo-500 bg-white dark:bg-slate-900 shadow-xs'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <button
            type="button"
            onClick={() => selectSection(personalOpen ? null : 'personal')}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer"
            aria-expanded={personalOpen}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <User className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                  {cv.personal.fullName || 'Your Name'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {[cv.personal.headline, cv.personal.email, cv.personal.location].filter(Boolean).join(' · ') ||
                    'Click to edit personal details'}
                </div>
              </div>
            </div>
            <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 whitespace-nowrap shrink-0">
              {personalOpen ? 'Done' : 'Edit'}
            </span>
          </button>

          {personalOpen && (
            <div className="px-4 pb-4 border-t border-slate-200 dark:border-slate-800">
              <PersonalDetailsEditor />
            </div>
          )}
        </div>

        {/* Two-column vs One-column Drop Zones */}
        {isTwoColumn ? (
          <div className="space-y-3">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 px-1">
              {tpl.name} uses two columns — drag sections between {tpl.sideColumnPosition === 'left' ? 'Sidebar (Left)' : 'Main'} and {tpl.sideColumnPosition === 'left' ? 'Main' : 'Sidebar (Right)'} or click the arrows button.
            </div>
            <div className="grid grid-cols-1 2xl:grid-cols-2 gap-3 items-start">
              {tpl.sideColumnPosition === 'left' ? (
                <>
                  <ColumnDropZone column="side" label="Left sidebar" sections={sideSections} isTwoColumn onOpenPublications={onOpenPublications} />
                  <ColumnDropZone column="main" label="Main column" sections={mainSections} isTwoColumn onOpenPublications={onOpenPublications} />
                </>
              ) : (
                <>
                  <ColumnDropZone column="main" label="Main column" sections={mainSections} isTwoColumn onOpenPublications={onOpenPublications} />
                  <ColumnDropZone column="side" label="Right sidebar" sections={sideSections} isTwoColumn onOpenPublications={onOpenPublications} />
                </>
              )}
            </div>
          </div>
        ) : (
          <ColumnDropZone column="main" label="Sections" sections={mainSections} isTwoColumn={false} onOpenPublications={onOpenPublications} />
        )}
      </div>
    </main>
  );
}
