import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { BookOpen, Copy, GripVertical, Plus, Trash2, Calendar, MapPin, Link2 } from 'lucide-react';
import { useCvStore } from '../store/useCvStore';
import { SECTION_CATALOG_MAP, createId } from '../data/sectionCatalog';
import type { BulletItem, CvEntry, CvSection } from '../types/cv';

function SortableBulletRow({
  bullet,
  onChange,
  onDelete,
}: {
  bullet: BulletItem;
  onChange: (text: string) => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: bullet.id,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-start gap-1.5 ${isDragging ? 'opacity-50' : ''}`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="mt-1.5 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-grab active:cursor-grabbing shrink-0"
        aria-label="Reorder bullet"
      >
        <GripVertical className="w-3.5 h-3.5" />
      </button>
      <textarea
        value={bullet.text}
        onChange={(e) => onChange(e.target.value)}
        rows={2}
        className="flex-1 min-w-0 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
        aria-label="Bullet point text"
      />
      <button
        type="button"
        onClick={onDelete}
        className="mt-1 p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded cursor-pointer shrink-0"
        aria-label="Delete bullet"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

function SortableEntryEditor({
  sectionId,
  sectionType,
  entry,
}: {
  sectionId: string;
  sectionType: CvSection['type'];
  entry: CvEntry;
}) {
  const updateEntry = useCvStore((s) => s.updateEntry);
  const deleteEntry = useCvStore((s) => s.deleteEntry);
  const duplicateEntryById = useCvStore((s) => s.duplicateEntryById);
  const addBullet = useCvStore((s) => s.addBullet);
  const updateBullet = useCvStore((s) => s.updateBullet);
  const deleteBullet = useCvStore((s) => s.deleteBullet);
  const reorderBulletsById = useCvStore((s) => s.reorderBulletsById);

  const catalog = SECTION_CATALOG_MAP[sectionType];
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: entry.id,
  });

  const bulletSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleBulletDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      reorderBulletsById(sectionId, entry.id, String(active.id), String(over.id));
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/70 p-3 space-y-2.5 ${
        isDragging ? 'opacity-60 ring-2 ring-indigo-500' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-grab active:cursor-grabbing shrink-0"
            aria-label={`Reorder entry ${entry.title}`}
          >
            <GripVertical className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
            {entry.title || 'Untitled entry'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => updateEntry(sectionId, entry.id, { showDate: !entry.showDate })}
            className={`p-1 rounded cursor-pointer ${
              entry.showDate
                ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60'
                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
            title="Toggle date field"
            aria-label="Toggle date field"
          >
            <Calendar className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => updateEntry(sectionId, entry.id, { showLocation: !entry.showLocation })}
            className={`p-1 rounded cursor-pointer ${
              entry.showLocation
                ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60'
                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
            title="Toggle location field"
            aria-label="Toggle location field"
          >
            <MapPin className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => updateEntry(sectionId, entry.id, { showLink: !entry.showLink })}
            className={`p-1 rounded cursor-pointer ${
              entry.showLink
                ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60'
                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
            title="Toggle link field"
            aria-label="Toggle link field"
          >
            <Link2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => duplicateEntryById(sectionId, entry.id)}
            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            title="Duplicate entry"
            aria-label={`Duplicate entry ${entry.title}`}
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => deleteEntry(sectionId, entry.id)}
            className="p-1 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
            title="Delete entry"
            aria-label={`Delete entry ${entry.title}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">
            {catalog.titlePlaceholder || 'Title'}
          </label>
          <input
            type="text"
            value={entry.title}
            onChange={(e) => updateEntry(sectionId, entry.id, { title: e.target.value })}
            className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">
            {catalog.subtitlePlaceholder || 'Subtitle'}
          </label>
          <input
            type="text"
            value={entry.subtitle}
            onChange={(e) => updateEntry(sectionId, entry.id, { subtitle: e.target.value })}
            className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {(entry.showDate || entry.showLocation || entry.showLink) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {entry.showDate && (
            <div>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">Date</label>
              <input
                type="text"
                value={entry.date ?? ''}
                onChange={(e) => updateEntry(sectionId, entry.id, { date: e.target.value })}
                placeholder="2023 -- Present"
                className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}
          {entry.showLocation && (
            <div>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">Location</label>
              <input
                type="text"
                value={entry.location ?? ''}
                onChange={(e) => updateEntry(sectionId, entry.id, { location: e.target.value })}
                placeholder="City, Country"
                className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}
          {entry.showLink && (
            <>
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">Link URL</label>
                <input
                  type="url"
                  value={entry.link ?? ''}
                  onChange={(e) => updateEntry(sectionId, entry.id, { link: e.target.value })}
                  placeholder="https://github.com/..."
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">Link label</label>
                <input
                  type="text"
                  value={entry.linkLabel ?? ''}
                  onChange={(e) => updateEntry(sectionId, entry.id, { linkLabel: e.target.value })}
                  placeholder="Optional label"
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </>
          )}
        </div>
      )}

      {sectionType === 'references' && (
        <div>
          <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">Contact note</label>
          <input
            type="text"
            value={entry.description ?? ''}
            onChange={(e) => updateEntry(sectionId, entry.id, { description: e.target.value })}
            placeholder="Available upon request"
            className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      )}

      {/* Bullets */}
      <div className="space-y-1.5 pt-1">
        {entry.bullets.length > 0 && (
          <DndContext
            sensors={bulletSensors}
            collisionDetection={closestCenter}
            onDragEnd={handleBulletDragEnd}
          >
            <SortableContext items={entry.bullets.map((b) => b.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-1.5">
                {entry.bullets.map((b) => (
                  <SortableBulletRow
                    key={b.id}
                    bullet={b}
                    onChange={(text) => updateBullet(sectionId, entry.id, b.id, text)}
                    onDelete={() => deleteBullet(sectionId, entry.id, b.id)}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}

        <button
          type="button"
          onClick={() => addBullet(sectionId, entry.id)}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          Add bullet
        </button>
      </div>
    </div>
  );
}

export function PersonalDetailsEditor() {
  const personal = useCvStore((s) => s.cv.personal);
  const updatePersonal = useCvStore((s) => s.updatePersonal);

  const fields: { key: keyof typeof personal; label: string; placeholder: string; type?: string }[] = [
    { key: 'fullName', label: 'Full name', placeholder: 'Maya Chen' },
    { key: 'headline', label: 'Headline / Role', placeholder: 'Senior Software Engineer' },
    { key: 'email', label: 'Email', placeholder: 'you@example.com', type: 'email' },
    { key: 'phone', label: 'Phone', placeholder: '+1 (555) 000-0000' },
    { key: 'location', label: 'Location', placeholder: 'Seattle, WA' },
    { key: 'website', label: 'Website', placeholder: 'https://yoursite.dev' },
    { key: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/in/...' },
    { key: 'github', label: 'GitHub', placeholder: 'https://github.com/...' },
    { key: 'orcid', label: 'ORCID iD', placeholder: '0000-0002-1825-0097' },
    { key: 'googleScholar', label: 'Google Scholar', placeholder: 'https://scholar.google.com/...' },
  ];

  return (
    <div className="space-y-3 pt-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {fields.map((f) => (
          <div key={f.key}>
            <label htmlFor={`personal-${f.key}`} className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-0.5">
              {f.label}
            </label>
            <input
              id={`personal-${f.key}`}
              type={f.type || 'text'}
              value={String(personal[f.key] ?? '')}
              onChange={(e) => updatePersonal({ [f.key]: e.target.value })}
              placeholder={f.placeholder}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        ))}
      </div>

      {/* Custom Links */}
      <div className="pt-1 space-y-1.5">
        {personal.customLinks.map((lnk) => (
          <div key={lnk.id} className="flex items-center gap-2">
            <input
              type="text"
              value={lnk.label}
              onChange={(e) =>
                updatePersonal({
                  customLinks: personal.customLinks.map((c) =>
                    c.id === lnk.id ? { ...c, label: e.target.value } : c,
                  ),
                })
              }
              placeholder="Label (e.g. Portfolio)"
              className="w-1/3 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs text-slate-900 dark:text-slate-100"
            />
            <input
              type="url"
              value={lnk.url}
              onChange={(e) =>
                updatePersonal({
                  customLinks: personal.customLinks.map((c) =>
                    c.id === lnk.id ? { ...c, url: e.target.value } : c,
                  ),
                })
              }
              placeholder="https://..."
              className="flex-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={() =>
                updatePersonal({
                  customLinks: personal.customLinks.filter((c) => c.id !== lnk.id),
                })
              }
              className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
              aria-label="Remove custom link"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            updatePersonal({
              customLinks: [
                ...personal.customLinks,
                { id: createId('lnk'), label: 'Portfolio', url: '' },
              ],
            })
          }
          className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          Add custom link
        </button>
      </div>
    </div>
  );
}

export function SectionEditorBody({
  section,
  onOpenPublications,
}: {
  section: CvSection;
  onOpenPublications?: () => void;
}) {
  const pubCount = useCvStore((s) => s.cv.publications?.length ?? 0);
  const updateSection = useCvStore((s) => s.updateSection);
  const addEntry = useCvStore((s) => s.addEntry);
  const reorderEntriesById = useCvStore((s) => s.reorderEntriesById);
  const addSkillGroup = useCvStore((s) => s.addSkillGroup);
  const updateSkillGroup = useCvStore((s) => s.updateSkillGroup);
  const deleteSkillGroup = useCvStore((s) => s.deleteSkillGroup);

  const catalog = SECTION_CATALOG_MAP[section.type];
  const entrySensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleEntryDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      reorderEntriesById(section.id, String(active.id), String(over.id));
    }
  };

  return (
    <div className="space-y-3 pt-3 mt-3 border-t border-slate-200 dark:border-slate-800">
      <div>
        <label htmlFor={`sec-title-${section.id}`} className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-0.5">
          Section heading
        </label>
        <input
          id={`sec-title-${section.id}`}
          type="text"
          value={section.title}
          onChange={(e) => updateSection(section.id, { title: e.target.value })}
          className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {section.type === 'publications' && onOpenPublications && (
        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-md border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30">
          <div className="text-[11px] text-amber-900 dark:text-amber-300">
            <strong>{pubCount}</strong> structured BibTeX / DOI / ORCID{' '}
            {pubCount === 1 ? 'entry' : 'entries'}. Grouped by type, sorted by year, with your name highlighted.
          </div>
          <button
            type="button"
            onClick={onOpenPublications}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded bg-amber-900 text-white dark:bg-amber-400 dark:text-stone-950 hover:opacity-90 cursor-pointer shrink-0"
          >
            <BookOpen className="w-3 h-3" />
            Manage Publications
          </button>
        </div>
      )}

      {catalog.mode === 'text' && (
        <div>
          <label htmlFor={`sec-text-${section.id}`} className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-0.5">
            Paragraph
          </label>
          <textarea
            id={`sec-text-${section.id}`}
            rows={4}
            value={section.text ?? ''}
            onChange={(e) => updateSection(section.id, { text: e.target.value })}
            className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed"
          />
        </div>
      )}

      {catalog.mode === 'groups' && (
        <div className="space-y-2">
          {(section.skillGroups ?? []).map((grp) => (
            <div key={grp.id} className="flex flex-col sm:flex-row gap-1.5 items-stretch sm:items-center">
              <input
                type="text"
                value={grp.category}
                onChange={(e) => updateSkillGroup(section.id, grp.id, { category: e.target.value })}
                placeholder={catalog.titlePlaceholder}
                className="sm:w-1/3 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={grp.items}
                onChange={(e) => updateSkillGroup(section.id, grp.id, { items: e.target.value })}
                placeholder={catalog.subtitlePlaceholder}
                className="flex-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => deleteSkillGroup(section.id, grp.id)}
                className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer self-end sm:self-center"
                aria-label={`Remove ${grp.category}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => addSkillGroup(section.id)}
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add row
          </button>
        </div>
      )}

      {catalog.mode === 'entries' && (
        <div className="space-y-2.5">
          <DndContext
            sensors={entrySensors}
            collisionDetection={closestCenter}
            onDragEnd={handleEntryDragEnd}
          >
            <SortableContext items={section.entries.map((e) => e.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-2.5">
                {section.entries.map((entry) => (
                  <SortableEntryEditor
                    key={entry.id}
                    sectionId={section.id}
                    sectionType={section.type}
                    entry={entry}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>

          <button
            type="button"
            onClick={() => addEntry(section.id)}
            className="w-full py-2 rounded-md border border-dashed border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Add entry to {section.title}
          </button>
        </div>
      )}
    </div>
  );
}
