import { create } from 'zustand';
import type {
  ColumnSlot,
  CvDocument,
  CvEntry,
  CvSection,
  CvStyleSettings,
  DocumentType,
  PersonalDetails,
  PublicationItem,
  SectionType,
  SkillGroup,
  TemplateId,
} from '../types/cv';
import { createBlankCv, createSampleCv } from '../data/sampleData';
import { SCIENTIST_SAMPLES } from '../data/scientistSamples';
import { createDefaultSection, createEmptyEntry, createId } from '../data/sectionCatalog';
import {
  computeFitToPageStyle,
  duplicateEntry,
  duplicateSection,
  moveSectionToColumn,
  reorderEntries,
  reorderSections,
  reorderToAcademicOrder,
  switchTemplatePreservingContent,
} from '../utils/cvHelpers';
import { normalizeDoi } from '../utils/publications';
import { TEMPLATE_MAP } from '../data/templates';

const STORAGE_KEY = 'foliotex_cv_state_v1';
const THEME_KEY = 'foliotex_theme_v1';
const DOCTYPE_KEY = 'foliotex_doctype_v1';
const MAX_HISTORY = 50;

function migrateTemplateId(rawId: string | undefined): TemplateId {
  if (rawId === 'moderncv') return 'moderncv-classic';
  if (rawId && rawId in TEMPLATE_MAP) return rawId as TemplateId;
  return 'jakes';
}

function loadInitialCv(): CvDocument {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CvDocument;
      if (parsed && parsed.personal && Array.isArray(parsed.sections)) {
        return {
          ...parsed,
          documentType: parsed.documentType === 'academic-cv' ? 'academic-cv' : 'resume',
          templateId: migrateTemplateId(parsed.templateId),
          publications: Array.isArray(parsed.publications) ? parsed.publications : [],
        };
      }
    }
  } catch {
    // Fallback to sample data
  }
  return {
    ...createSampleCv(),
    documentType: 'resume',
    publications: [],
  };
}

function loadInitialDocumentTypeChosen(): boolean {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return true;
  }
  try {
    return localStorage.getItem(DOCTYPE_KEY) === '1';
  } catch {
    return false;
  }
}

function loadInitialDarkMode(): boolean {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (raw === 'dark') return true;
    if (raw === 'light') return false;
  } catch {
    // Ignore storage failures
  }
  return false;
}

function persistCv(cv: CvDocument) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cv));
  } catch {
    // Quota or private mode
  }
}

function persistDocTypeChosen() {
  try {
    localStorage.setItem(DOCTYPE_KEY, '1');
  } catch {
    // Ignore
  }
}

export type AppView = 'gallery' | 'editor';
export type RightTab = 'preview' | 'latex';
export type MobileTab = 'sections' | 'editor' | 'preview';

export interface CompileStatus {
  available: boolean;
  checked: boolean;
  engine: string;
  shellEscape: boolean;
  message: string;
}

interface CvStoreState {
  cv: CvDocument;
  past: CvDocument[];
  future: CvDocument[];
  lastSavedAt: string | null;

  documentTypeChosen: boolean;
  view: AppView;
  rightTab: RightTab;
  mobileTab: MobileTab;
  selectedSectionId: string | 'personal' | null;
  selectedEntryId: string | null;
  darkMode: boolean;

  compileStatus: CompileStatus;
  toastMessage: string | null;

  // Navigation / UI
  setView: (view: AppView) => void;
  setRightTab: (tab: RightTab) => void;
  setMobileTab: (tab: MobileTab) => void;
  selectSection: (id: string | 'personal' | null, entryId?: string | null) => void;
  toggleDarkMode: () => void;
  setCompileStatus: (status: CompileStatus) => void;
  showToast: (msg: string) => void;
  clearToast: () => void;

  // Document type & Fit-to-Page
  setDocumentType: (type: DocumentType, openGallery?: boolean) => void;
  resetDocumentTypeChoice: () => void;
  fitToOnePage: () => void;
  reorderAcademicSections: () => void;

  // History
  undo: () => void;
  redo: () => void;

  // Document-level actions
  switchTemplate: (templateId: TemplateId, openEditor?: boolean) => void;
  updateStyle: (patch: Partial<CvStyleSettings>) => void;
  updatePersonal: (patch: Partial<PersonalDetails>) => void;
  loadSampleData: () => void;
  loadScientistSample: (sampleId: string, openEditor?: boolean) => void;
  loadBlankCv: () => void;
  importCv: (doc: CvDocument) => void;

  // Publications actions
  setPublications: (items: PublicationItem[]) => void;
  addPublications: (items: PublicationItem[]) => number;
  updatePublication: (id: string, patch: Partial<PublicationItem>) => void;
  deletePublication: (id: string) => void;
  setHighlightAuthorName: (name: string) => void;
  setUseBibtex: (val: boolean) => void;

  // Section-level actions
  addSection: (type: Exclude<SectionType, 'personal'>, column?: ColumnSlot) => string;
  updateSection: (sectionId: string, patch: Partial<CvSection>) => void;
  toggleSectionVisibility: (sectionId: string) => void;
  deleteSection: (sectionId: string) => void;
  duplicateSectionById: (sectionId: string) => void;
  moveSectionColumn: (sectionId: string, column: ColumnSlot, beforeSectionId?: string) => void;
  reorderSectionsById: (activeId: string, overId: string) => void;

  // Entry-level actions
  addEntry: (sectionId: string) => string;
  updateEntry: (sectionId: string, entryId: string, patch: Partial<CvEntry>) => void;
  deleteEntry: (sectionId: string, entryId: string) => void;
  duplicateEntryById: (sectionId: string, entryId: string) => void;
  reorderEntriesById: (sectionId: string, activeId: string, overId: string) => void;

  // Bullet-level actions
  addBullet: (sectionId: string, entryId: string, text?: string) => void;
  updateBullet: (sectionId: string, entryId: string, bulletId: string, text: string) => void;
  deleteBullet: (sectionId: string, entryId: string, bulletId: string) => void;
  reorderBulletsById: (sectionId: string, entryId: string, activeId: string, overId: string) => void;

  // Skill/Group-level actions
  addSkillGroup: (sectionId: string) => void;
  updateSkillGroup: (sectionId: string, groupId: string, patch: Partial<SkillGroup>) => void;
  deleteSkillGroup: (sectionId: string, groupId: string) => void;
}

const initialCv = loadInitialCv();
const initialDark = loadInitialDarkMode();
const initialChosen = loadInitialDocumentTypeChosen();

if (typeof document !== 'undefined') {
  document.documentElement.classList.toggle('dark', initialDark);
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;

export const useCvStore = create<CvStoreState>((set, get) => {
  const commit = (updater: (cv: CvDocument) => CvDocument) => {
    set((state) => {
      const next = {
        ...updater(state.cv),
        updatedAt: new Date().toISOString(),
      };
      persistCv(next);
      return {
        cv: next,
        past: [...state.past.slice(-MAX_HISTORY + 1), state.cv],
        future: [],
        lastSavedAt: next.updatedAt,
      };
    });
  };

  return {
    cv: initialCv,
    past: [],
    future: [],
    lastSavedAt: initialCv.updatedAt,

    documentTypeChosen: initialChosen,
    view:
      typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1'
        ? 'editor'
        : 'gallery',
    rightTab: 'preview',
    mobileTab: 'editor',
    selectedSectionId: null,
    selectedEntryId: null,
    darkMode: initialDark,

    compileStatus: {
      available: false,
      checked: false,
      engine: 'tectonic',
      shellEscape: false,
      message: 'Checking compiler availability...',
    },
    toastMessage: null,

    setView: (view) => set({ view }),
    setRightTab: (rightTab) => set({ rightTab }),
    setMobileTab: (mobileTab) => set({ mobileTab }),
    selectSection: (selectedSectionId, selectedEntryId = null) =>
      set({ selectedSectionId, selectedEntryId }),

    toggleDarkMode: () =>
      set((state) => {
        const next = !state.darkMode;
        if (typeof document !== 'undefined') {
          document.documentElement.classList.toggle('dark', next);
        }
        try {
          localStorage.setItem(THEME_KEY, next ? 'dark' : 'light');
        } catch {
          // Ignore
        }
        return { darkMode: next };
      }),

    setCompileStatus: (compileStatus) => set({ compileStatus }),

    showToast: (msg) => {
      if (toastTimer) clearTimeout(toastTimer);
      set({ toastMessage: msg });
      toastTimer = setTimeout(() => set({ toastMessage: null }), 3000);
    },
    clearToast: () => set({ toastMessage: null }),

    setDocumentType: (type, openGallery = false) => {
      persistDocTypeChosen();
      commit((cv) => ({
        ...cv,
        documentType: type,
      }));
      set({
        documentTypeChosen: true,
        ...(openGallery ? { view: 'gallery' } : {}),
      });
      get().showToast(
        type === 'academic-cv'
          ? 'Switched to Scientist / Academic CV (multi-page)'
          : 'Switched to Resume mode (one-page rule active)',
      );
    },

    resetDocumentTypeChoice: () => {
      try {
        localStorage.removeItem(DOCTYPE_KEY);
      } catch {
        // Ignore
      }
      set({ documentTypeChosen: false });
    },

    fitToOnePage: () => {
      const current = get().cv;
      const step = computeFitToPageStyle(current.style);
      if (step.changed) {
        commit((cv) => ({
          ...cv,
          style: step.nextStyle,
        }));
      }
      get().showToast(step.label);
    },

    reorderAcademicSections: () => {
      commit((cv) => ({
        ...cv,
        sections: reorderToAcademicOrder(cv.sections),
      }));
      get().showToast('Applied academic section order');
    },

    undo: () =>
      set((state) => {
        if (state.past.length === 0) return state;
        const previous = state.past[state.past.length - 1];
        persistCv(previous);
        return {
          cv: previous,
          past: state.past.slice(0, -1),
          future: [state.cv, ...state.future.slice(0, MAX_HISTORY - 1)],
          lastSavedAt: new Date().toISOString(),
        };
      }),

    redo: () =>
      set((state) => {
        if (state.future.length === 0) return state;
        const next = state.future[0];
        persistCv(next);
        return {
          cv: next,
          past: [...state.past, state.cv],
          future: state.future.slice(1),
          lastSavedAt: new Date().toISOString(),
        };
      }),

    switchTemplate: (templateId, openEditor = false) => {
      commit((cv) => switchTemplatePreservingContent(cv, templateId));
      if (openEditor) {
        set({ view: 'editor' });
      }
    },

    updateStyle: (patch) =>
      commit((cv) => ({
        ...cv,
        style: { ...cv.style, ...patch },
      })),

    updatePersonal: (patch) =>
      commit((cv) => ({
        ...cv,
        personal: { ...cv.personal, ...patch },
      })),

    loadSampleData: () => {
      const currentTpl = get().cv.templateId;
      commit(() => ({
        ...switchTemplatePreservingContent(createSampleCv(), currentTpl),
        documentType: 'resume',
        publications: [],
      }));
      set({ selectedSectionId: null, selectedEntryId: null });
      get().showToast('Sample software resume loaded');
    },

    loadScientistSample: (sampleId, openEditor = true) => {
      const entry = SCIENTIST_SAMPLES.find((s) => s.id === sampleId);
      if (!entry) return;
      persistDocTypeChosen();
      const doc = entry.create();
      commit(() => doc);
      set({
        documentTypeChosen: true,
        selectedSectionId: null,
        selectedEntryId: null,
        ...(openEditor ? { view: 'editor' } : {}),
      });
      get().showToast(`Loaded ${entry.label}`);
    },

    loadBlankCv: () => {
      const currentTpl = get().cv.templateId;
      const currentType = get().cv.documentType ?? 'resume';
      commit(() => ({
        ...switchTemplatePreservingContent(createBlankCv(), currentTpl),
        documentType: currentType,
        publications: [],
      }));
      set({ selectedSectionId: 'personal', selectedEntryId: null });
      get().showToast('Started blank document');
    },

    importCv: (doc) => {
      persistDocTypeChosen();
      commit(() => ({
        ...doc,
        documentType: doc.documentType ?? 'resume',
        publications: doc.publications ?? [],
      }));
      set({
        documentTypeChosen: true,
        selectedSectionId: null,
        selectedEntryId: null,
        view: 'editor',
      });
      get().showToast('CV imported from JSON');
    },

    setPublications: (items) =>
      commit((cv) => ({
        ...cv,
        publications: items,
      })),

    addPublications: (items) => {
      const existing = get().cv.publications ?? [];
      const seenDois = new Set(existing.map((p) => (p.doi ? normalizeDoi(p.doi).toLowerCase() : '')).filter(Boolean));
      const seenTitles = new Set(existing.map((p) => p.title.trim().toLowerCase()));
      const fresh: PublicationItem[] = [];

      for (const item of items) {
        const doiNorm = item.doi ? normalizeDoi(item.doi).toLowerCase() : '';
        const titleNorm = item.title.trim().toLowerCase();
        if (doiNorm && seenDois.has(doiNorm)) continue;
        if (seenTitles.has(titleNorm)) continue;
        if (doiNorm) seenDois.add(doiNorm);
        seenTitles.add(titleNorm);
        fresh.push(item);
      }

      if (fresh.length === 0) return 0;

      commit((cv) => {
        const hasPubSec = cv.sections.some((s) => s.type === 'publications');
        const nextSections = hasPubSec
          ? cv.sections.map((s) => (s.type === 'publications' ? { ...s, visible: true } : s))
          : [...cv.sections, createDefaultSection('publications', 'main')];
        return {
          ...cv,
          sections: nextSections,
          publications: [...(cv.publications ?? []), ...fresh],
          useBibtex: true,
        };
      });
      return fresh.length;
    },

    updatePublication: (id, patch) =>
      commit((cv) => ({
        ...cv,
        publications: (cv.publications ?? []).map((p) => (p.id === id ? { ...p, ...patch } : p)),
      })),

    deletePublication: (id) =>
      commit((cv) => ({
        ...cv,
        publications: (cv.publications ?? []).filter((p) => p.id !== id),
      })),

    setHighlightAuthorName: (name) =>
      commit((cv) => ({
        ...cv,
        highlightAuthorName: name,
      })),

    setUseBibtex: (val) =>
      commit((cv) => ({
        ...cv,
        useBibtex: val,
      })),

    addSection: (type, column) => {
      const newSec = createDefaultSection(type, column);
      commit((cv) => ({
        ...cv,
        sections: [...cv.sections, newSec],
      }));
      set({ selectedSectionId: newSec.id, selectedEntryId: newSec.entries[0]?.id ?? null });
      get().showToast(`Added ${newSec.title}`);
      return newSec.id;
    },

    updateSection: (sectionId, patch) =>
      commit((cv) => ({
        ...cv,
        sections: cv.sections.map((s) => (s.id === sectionId ? { ...s, ...patch } : s)),
      })),

    toggleSectionVisibility: (sectionId) =>
      commit((cv) => ({
        ...cv,
        sections: cv.sections.map((s) => (s.id === sectionId ? { ...s, visible: !s.visible } : s)),
      })),

    deleteSection: (sectionId) => {
      commit((cv) => ({
        ...cv,
        sections: cv.sections.filter((s) => s.id !== sectionId),
      }));
      if (get().selectedSectionId === sectionId) {
        set({ selectedSectionId: null, selectedEntryId: null });
      }
      get().showToast('Section deleted');
    },

    duplicateSectionById: (sectionId) => {
      const res = duplicateSection(get().cv.sections, sectionId);
      if (!res) return;
      commit((cv) => ({ ...cv, sections: res.sections }));
      set({ selectedSectionId: res.newId });
      get().showToast('Section duplicated');
    },

    moveSectionColumn: (sectionId, column, beforeSectionId) =>
      commit((cv) => ({
        ...cv,
        sections: moveSectionToColumn(cv.sections, sectionId, column, beforeSectionId),
      })),

    reorderSectionsById: (activeId, overId) =>
      commit((cv) => ({
        ...cv,
        sections: reorderSections(cv.sections, activeId, overId),
      })),

    addEntry: (sectionId) => {
      const sec = get().cv.sections.find((s) => s.id === sectionId);
      const entry = createEmptyEntry(sec?.type ?? 'custom');
      commit((cv) => ({
        ...cv,
        sections: cv.sections.map((s) =>
          s.id === sectionId ? { ...s, visible: true, entries: [...s.entries, entry] } : s,
        ),
      }));
      set({ selectedSectionId: sectionId, selectedEntryId: entry.id });
      return entry.id;
    },

    updateEntry: (sectionId, entryId, patch) =>
      commit((cv) => ({
        ...cv,
        sections: cv.sections.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                entries: s.entries.map((e) => (e.id === entryId ? { ...e, ...patch } : e)),
              }
            : s,
        ),
      })),

    deleteEntry: (sectionId, entryId) =>
      commit((cv) => ({
        ...cv,
        sections: cv.sections.map((s) =>
          s.id === sectionId ? { ...s, entries: s.entries.filter((e) => e.id !== entryId) } : s,
        ),
      })),

    duplicateEntryById: (sectionId, entryId) => {
      const sec = get().cv.sections.find((s) => s.id === sectionId);
      if (!sec) return;
      const res = duplicateEntry(sec.entries, entryId);
      if (!res) return;
      commit((cv) => ({
        ...cv,
        sections: cv.sections.map((s) => (s.id === sectionId ? { ...s, entries: res.entries } : s)),
      }));
      set({ selectedEntryId: res.newId });
    },

    reorderEntriesById: (sectionId, activeId, overId) =>
      commit((cv) => ({
        ...cv,
        sections: cv.sections.map((s) =>
          s.id === sectionId ? { ...s, entries: reorderEntries(s.entries, activeId, overId) } : s,
        ),
      })),

    addBullet: (sectionId, entryId, text = 'New accomplishment or key contribution.') =>
      commit((cv) => ({
        ...cv,
        sections: cv.sections.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                entries: s.entries.map((e) =>
                  e.id === entryId
                    ? { ...e, bullets: [...e.bullets, { id: createId('bullet'), text }] }
                    : e,
                ),
              }
            : s,
        ),
      })),

    updateBullet: (sectionId, entryId, bulletId, text) =>
      commit((cv) => ({
        ...cv,
        sections: cv.sections.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                entries: s.entries.map((e) =>
                  e.id === entryId
                    ? {
                        ...e,
                        bullets: e.bullets.map((b) => (b.id === bulletId ? { ...b, text } : b)),
                      }
                    : e,
                ),
              }
            : s,
        ),
      })),

    deleteBullet: (sectionId, entryId, bulletId) =>
      commit((cv) => ({
        ...cv,
        sections: cv.sections.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                entries: s.entries.map((e) =>
                  e.id === entryId
                    ? { ...e, bullets: e.bullets.filter((b) => b.id !== bulletId) }
                    : e,
                ),
              }
            : s,
        ),
      })),

    reorderBulletsById: (sectionId, entryId, activeId, overId) =>
      commit((cv) => ({
        ...cv,
        sections: cv.sections.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                entries: s.entries.map((e) => {
                  if (e.id !== entryId) return e;
                  const fromIdx = e.bullets.findIndex((b) => b.id === activeId);
                  const toIdx = e.bullets.findIndex((b) => b.id === overId);
                  if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return e;
                  const next = [...e.bullets];
                  const [moved] = next.splice(fromIdx, 1);
                  next.splice(toIdx, 0, moved);
                  return { ...e, bullets: next };
                }),
              }
            : s,
        ),
      })),

    addSkillGroup: (sectionId) =>
      commit((cv) => ({
        ...cv,
        sections: cv.sections.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                visible: true,
                skillGroups: [
                  ...(s.skillGroups ?? []),
                  { id: createId('grp'), category: 'Category', items: 'Skill 1, Skill 2, Skill 3' },
                ],
              }
            : s,
        ),
      })),

    updateSkillGroup: (sectionId, groupId, patch) =>
      commit((cv) => ({
        ...cv,
        sections: cv.sections.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                skillGroups: (s.skillGroups ?? []).map((g) => (g.id === groupId ? { ...g, ...patch } : g)),
              }
            : s,
        ),
      })),

    deleteSkillGroup: (sectionId, groupId) =>
      commit((cv) => ({
        ...cv,
        sections: cv.sections.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                skillGroups: (s.skillGroups ?? []).filter((g) => g.id !== groupId),
              }
            : s,
        ),
      })),
  };
});
