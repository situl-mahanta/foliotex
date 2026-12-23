import { useDraggable } from '@dnd-kit/core';
import {
  AlignLeft,
  ArrowUpDown,
  Award,
  Banknote,
  BookMarked,
  BookOpen,
  Briefcase,
  Database,
  FileBadge,
  FileText,
  FlaskConical,
  FolderGit2,
  Globe,
  GraduationCap,
  GripVertical,
  HeartHandshake,
  LayoutGrid,
  Lightbulb,
  Medal,
  Microscope,
  Plus,
  Presentation,
  ScrollText,
  Sparkles,
  User,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { SECTION_CATALOG, type SectionCatalogItem } from '../data/sectionCatalog';
import { TEMPLATES, TEMPLATE_MAP } from '../data/templates';
import { useCvStore } from '../store/useCvStore';
import type { FontOption, MarginScale, SectionType, SpacingScale } from '../types/cv';

const SECTION_ICONS: Record<SectionType, React.ComponentType<{ className?: string }>> = {
  personal: User,
  summary: AlignLeft,
  education: GraduationCap,
  experience: Briefcase,
  projects: FolderGit2,
  skills: Wrench,
  publications: BookOpen,
  certifications: FileBadge,
  awards: Award,
  languages: Globe,
  volunteering: HeartHandshake,
  interests: Sparkles,
  references: Users,
  custom: LayoutGrid,
  // Scientist / Academic CV sections
  'research-interests': Microscope,
  'research-experience': FlaskConical,
  preprints: ScrollText,
  patents: Lightbulb,
  'conference-talks': Presentation,
  posters: FileText,
  grants: Banknote,
  fellowships: Medal,
  teaching: BookMarked,
  mentoring: UserCheck,
  'peer-review': BookOpen,
  'lab-techniques': FlaskConical,
  'software-datasets': Database,
  memberships: Users,
};

function DraggableCatalogRow({
  item,
  alreadyExists,
  onQuickAdd,
}: {
  item: SectionCatalogItem;
  alreadyExists: boolean;
  onQuickAdd: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `catalog:${item.type}`,
    data: { source: 'catalog', sectionType: item.type },
  });
  const Icon = SECTION_ICONS[item.type];

  return (
    <div
      ref={setNodeRef}
      className={`group flex items-center justify-between gap-2 px-2 py-1.5 rounded-md border transition-colors ${
        isDragging
          ? 'opacity-40 border-indigo-400 bg-indigo-50 dark:bg-indigo-950/40'
          : 'border-transparent hover:border-slate-200 dark:hover:border-slate-700 hover:bg-white dark:hover:bg-slate-900'
      }`}
    >
      <div
        {...listeners}
        {...attributes}
        className="flex items-center gap-2 min-w-0 flex-1 cursor-grab active:cursor-grabbing"
        title={`Drag ${item.label} into CV`}
      >
        <GripVertical className="w-3.5 h-3.5 text-slate-400 opacity-60 group-hover:opacity-100 shrink-0" />
        <Icon className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
        <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
          {item.label}
        </span>
      </div>
      <button
        type="button"
        onClick={onQuickAdd}
        disabled={!item.allowMultiple && alreadyExists}
        className="p-1 rounded text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shrink-0"
        aria-label={`Add ${item.label} section`}
        title={!item.allowMultiple && alreadyExists ? `${item.label} is already in your CV` : `Add ${item.label}`}
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

interface SectionsPanelProps {
  onAfterAdd?: () => void;
  onOpenPublications?: () => void;
  onOpenSamples?: () => void;
}

export function SectionsPanel({ onAfterAdd, onOpenPublications, onOpenSamples }: SectionsPanelProps) {
  const cv = useCvStore((s) => s.cv);
  const addSection = useCvStore((s) => s.addSection);
  const selectSection = useCvStore((s) => s.selectSection);
  const switchTemplate = useCvStore((s) => s.switchTemplate);
  const updateStyle = useCvStore((s) => s.updateStyle);
  const reorderAcademicSections = useCvStore((s) => s.reorderAcademicSections);

  const tpl = TEMPLATE_MAP[cv.templateId];
  const existingTypes = new Set(cv.sections.map((s) => s.type));
  const isAcademic = cv.documentType === 'academic-cv';

  const coreItems = SECTION_CATALOG.filter((item) => item.group === 'core');
  const scientistItems = SECTION_CATALOG.filter((item) => item.group === 'scientist');

  const spacingValue: SpacingScale = cv.style.spacingScale ?? (cv.style.compact ? 'tight' : 'normal');
  const marginValue: MarginScale = cv.style.marginScale ?? (cv.style.compact ? 'narrow' : 'normal');

  return (
    <aside
      aria-label="Available sections and style settings"
      className="h-full overflow-y-auto panel-scroll bg-slate-50 dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 p-4 space-y-5"
    >
      {/* Quick Scientist Actions */}
      <div className="space-y-1.5">
        <button
          type="button"
          onClick={() => {
            selectSection('personal');
            onAfterAdd?.();
          }}
          className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-left text-xs font-medium text-slate-800 dark:text-slate-200 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors cursor-pointer"
        >
          <User className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span className="truncate">Personal details</span>
        </button>

        {onOpenPublications && (
          <button
            type="button"
            onClick={onOpenPublications}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 text-left text-xs font-medium text-amber-900 dark:text-amber-300 hover:bg-amber-100/80 dark:hover:bg-amber-950/60 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 min-w-0 truncate">
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">BibTeX / DOI / ORCID</span>
            </span>
            <span className="tabular-nums text-[11px] shrink-0">{cv.publications?.length ?? 0}</span>
          </button>
        )}

        <div className="flex gap-1.5">
          {onOpenSamples && (
            <button
              type="button"
              onClick={onOpenSamples}
              className="flex-1 px-2 py-1.5 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Load sample...
            </button>
          )}
          {isAcademic && (
            <button
              type="button"
              onClick={reorderAcademicSections}
              className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Reorder sections to standard academic CV sequence"
            >
              <ArrowUpDown className="w-3 h-3" />
              Order
            </button>
          )}
        </div>
      </div>

      {/* Scientist / Academic Sections (shown first in Academic CV mode) */}
      {isAcademic && (
        <div>
          <div className="flex items-baseline justify-between mb-1.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-400">
              Scientist &amp; Academic
            </h2>
            <span className="text-[10px] text-slate-400">16 sections</span>
          </div>
          <div className="space-y-0.5">
            {scientistItems.map((item) => (
              <DraggableCatalogRow
                key={item.type}
                item={item}
                alreadyExists={existingTypes.has(item.type)}
                onQuickAdd={() => {
                  addSection(item.type, tpl.layout === 'two-column' ? item.defaultColumn : 'main');
                  onAfterAdd?.();
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Core Sections */}
      <div>
        <div className="flex items-baseline justify-between mb-1.5">
          <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
            Core Sections
          </h2>
          <span className="text-[10px] text-slate-400">Drag or +</span>
        </div>
        <div className="space-y-0.5">
          {coreItems.map((item) => (
            <DraggableCatalogRow
              key={item.type}
              item={item}
              alreadyExists={existingTypes.has(item.type)}
              onQuickAdd={() => {
                addSection(item.type, tpl.layout === 'two-column' ? item.defaultColumn : 'main');
                onAfterAdd?.();
              }}
            />
          ))}
        </div>
      </div>

      {/* Scientist Sections (shown below core when in Resume mode) */}
      {!isAcademic && (
        <div>
          <div className="flex items-baseline justify-between mb-1.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-400">
              Scientist &amp; Academic
            </h2>
            <span className="text-[10px] text-slate-400">16 sections</span>
          </div>
          <div className="space-y-0.5">
            {scientistItems.map((item) => (
              <DraggableCatalogRow
                key={item.type}
                item={item}
                alreadyExists={existingTypes.has(item.type)}
                onQuickAdd={() => {
                  addSection(item.type, tpl.layout === 'two-column' ? item.defaultColumn : 'main');
                  onAfterAdd?.();
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Template & Style Controls */}
      <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
        <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
          Template &amp; Layout
        </h2>

        <div>
          <label htmlFor="template-select" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
            Template ({TEMPLATES.length})
          </label>
          <select
            id="template-select"
            value={cv.templateId}
            onChange={(e) => switchTemplate(e.target.value as typeof cv.templateId)}
            className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            <optgroup label="Single-column (ATS-friendly)">
              {TEMPLATES.filter((t) => t.layout === 'one-column').map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.engine})
                </option>
              ))}
            </optgroup>
            <optgroup label="Two-column (higher ATS risk)">
              {TEMPLATES.filter((t) => t.layout === 'two-column').map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.engine})
                </option>
              ))}
            </optgroup>
          </select>
          <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span>{tpl.engine}</span>
            <span aria-hidden="true">·</span>
            <span>{tpl.licenseShort}</span>
          </div>
          {tpl.atsRisk === 'high' && (
            <div className="mt-1 text-[11px] font-medium text-amber-700 dark:text-amber-400 leading-snug">
              Warning: Higher ATS risk (two-column layout may scramble parser reading order).
            </div>
          )}
        </div>

        <div>
          <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1.5">
            Font family
          </div>
          <div className="grid grid-cols-3 gap-1 p-0.5 rounded-md bg-slate-200/75 dark:bg-slate-900">
            {(['serif', 'modern', 'sans'] as FontOption[]).map((font) => (
              <button
                key={font}
                type="button"
                onClick={() => updateStyle({ font })}
                className={`py-1 text-[11px] font-medium rounded capitalize transition-colors cursor-pointer ${
                  cv.style.font === font
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {font}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
              Accent color
            </span>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 uppercase tabular-nums">
              {cv.style.accentColor}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {tpl.accentSwatches.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => updateStyle({ accentColor: color })}
                className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                  cv.style.accentColor.toLowerCase() === color.toLowerCase()
                    ? 'scale-110 ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-slate-950 border-white'
                    : 'border-slate-300 dark:border-slate-700 hover:scale-105'
                }`}
                style={{ backgroundColor: color }}
                aria-label={`Set accent color ${color}`}
              />
            ))}
            <label
              className="w-6 h-6 rounded-full border border-dashed border-slate-400 dark:border-slate-600 flex items-center justify-center cursor-pointer overflow-hidden relative"
              title="Pick custom accent color"
            >
              <input
                type="color"
                value={cv.style.accentColor}
                onChange={(e) => updateStyle({ accentColor: e.target.value })}
                className="absolute inset-0 opacity-0 cursor-pointer"
                aria-label="Custom accent color"
              />
              <span className="text-[11px] text-slate-500">+</span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="page-size-select" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              Page size
            </label>
            <select
              id="page-size-select"
              value={cv.style.pageSize}
              onChange={(e) => updateStyle({ pageSize: e.target.value as 'letter' | 'a4' })}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 px-2 py-1.5 cursor-pointer"
            >
              <option value="letter">US Letter</option>
              <option value="a4">A4</option>
            </select>
          </div>
          <div>
            <label htmlFor="font-size-select" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              Text size
            </label>
            <select
              id="font-size-select"
              value={cv.style.fontSizePt}
              onChange={(e) => updateStyle({ fontSizePt: Number(e.target.value) as 9 | 10 | 11 })}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 px-2 py-1.5 cursor-pointer tabular-nums"
            >
              {!isAcademic && (
                <option value={10}>10 pt (min floor)</option>
              )}
              {isAcademic && <option value={9}>9 pt</option>}
              {isAcademic && <option value={10}>10 pt</option>}
              <option value={11}>11 pt</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="spacing-select" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              Spacing
            </label>
            <select
              id="spacing-select"
              value={spacingValue}
              onChange={(e) =>
                updateStyle({
                  spacingScale: e.target.value as SpacingScale,
                  compact: e.target.value !== 'normal',
                })
              }
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 px-2 py-1.5 cursor-pointer"
            >
              <option value="normal">Normal</option>
              <option value="tight">Tight</option>
              <option value="ultra-tight">Ultra-tight</option>
            </select>
          </div>
          <div>
            <label htmlFor="margin-select" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              Margins
            </label>
            <select
              id="margin-select"
              value={marginValue}
              onChange={(e) =>
                updateStyle({
                  marginScale: e.target.value as MarginScale,
                  compact: e.target.value === 'narrow' || spacingValue !== 'normal',
                })
              }
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 px-2 py-1.5 cursor-pointer"
            >
              <option value="normal">Normal</option>
              <option value="narrow">Narrow</option>
            </select>
          </div>
        </div>
      </div>
    </aside>
  );
}
