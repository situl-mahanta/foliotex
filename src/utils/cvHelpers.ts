import { z } from 'zod';
import type {
  ColumnSlot,
  CvDocument,
  CvEntry,
  CvSection,
  CvStyleSettings,
  TemplateId,
} from '../types/cv';
import { ACADEMIC_SECTION_ORDER, createId } from '../data/sectionCatalog';
import { TEMPLATE_IDS, TEMPLATE_MAP } from '../data/templates';

export function arrayMove<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= list.length || toIndex >= list.length) {
    return list;
  }
  const copy = [...list];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

export function reorderSections(sections: CvSection[], activeId: string, overId: string): CvSection[] {
  const fromIdx = sections.findIndex((s) => s.id === activeId);
  const toIdx = sections.findIndex((s) => s.id === overId);
  if (fromIdx === -1 || toIdx === -1) return sections;
  return arrayMove(sections, fromIdx, toIdx);
}

export function reorderToAcademicOrder(sections: CvSection[]): CvSection[] {
  const rank = (s: CvSection) => {
    const idx = ACADEMIC_SECTION_ORDER.indexOf(s.type);
    return idx === -1 ? 999 : idx;
  };
  return [...sections].sort((a, b) => rank(a) - rank(b));
}

export function moveSectionToColumn(
  sections: CvSection[],
  sectionId: string,
  targetColumn: ColumnSlot,
  beforeSectionId?: string,
): CvSection[] {
  const idx = sections.findIndex((s) => s.id === sectionId);
  if (idx === -1) return sections;
  const updated: CvSection = { ...sections[idx], column: targetColumn };
  const without = sections.filter((s) => s.id !== sectionId);

  if (!beforeSectionId) {
    return [...without, updated];
  }
  const targetIdx = without.findIndex((s) => s.id === beforeSectionId);
  if (targetIdx === -1) return [...without, updated];
  const copy = [...without];
  copy.splice(targetIdx, 0, updated);
  return copy;
}

export function duplicateSection(sections: CvSection[], sectionId: string): { sections: CvSection[]; newId: string } | null {
  const idx = sections.findIndex((s) => s.id === sectionId);
  if (idx === -1) return null;
  const original = sections[idx];
  const newId = createId('sec');
  const cloned: CvSection = {
    ...original,
    id: newId,
    title: `${original.title} (Copy)`,
    entries: original.entries.map((entry) => ({
      ...entry,
      id: createId('entry'),
      bullets: entry.bullets.map((b) => ({ ...b, id: createId('bullet') })),
    })),
    skillGroups: original.skillGroups?.map((g) => ({ ...g, id: createId('grp') })),
  };
  const copy = [...sections];
  copy.splice(idx + 1, 0, cloned);
  return { sections: copy, newId };
}

export function duplicateEntry(entries: CvEntry[], entryId: string): { entries: CvEntry[]; newId: string } | null {
  const idx = entries.findIndex((e) => e.id === entryId);
  if (idx === -1) return null;
  const orig = entries[idx];
  const newId = createId('entry');
  const cloned: CvEntry = {
    ...orig,
    id: newId,
    title: `${orig.title} (Copy)`,
    bullets: orig.bullets.map((b) => ({ ...b, id: createId('bullet') })),
  };
  const copy = [...entries];
  copy.splice(idx + 1, 0, cloned);
  return { entries: copy, newId };
}

export function reorderEntries(entries: CvEntry[], activeId: string, overId: string): CvEntry[] {
  const fromIdx = entries.findIndex((e) => e.id === activeId);
  const toIdx = entries.findIndex((e) => e.id === overId);
  if (fromIdx === -1 || toIdx === -1) return entries;
  return arrayMove(entries, fromIdx, toIdx);
}

/**
 * Estimates whether the visible CV content exceeds a single page.
 * Returns normalized fullness ratio (1.0 = 100% of one page) and estimated page count.
 */
export function estimatePageFill(cv: CvDocument): {
  ratio: number;
  pages: number;
  overflowsOnePage: boolean;
} {
  const tpl = TEMPLATE_MAP[cv.templateId];
  const visible = cv.sections.filter((s) => s.visible);
  const spacingMult =
    cv.style.spacingScale === 'ultra-tight'
      ? 0.8
      : cv.style.spacingScale === 'tight' || cv.style.compact
        ? 0.9
        : 1.08;
  const marginBonus = cv.style.marginScale === 'narrow' ? 1.09 : 1.0;
  const scaleFactor =
    (cv.style.fontSizePt / 10) * spacingMult * (cv.style.pageSize === 'a4' ? 0.94 : 1.0);

  const measureSection = (s: CvSection, colWidthFactor: number): number => {
    let pts = 26; // section header + rule
    if (s.type === 'summary' && s.text) {
      pts += Math.ceil(s.text.length / (82 * colWidthFactor)) * 13 + 6;
    }
    if (s.type === 'publications' && (cv.publications?.length ?? 0) > 0) {
      pts += (cv.publications?.length ?? 0) * 32;
    }
    if (s.skillGroups) {
      pts += s.skillGroups.reduce((sum, g) => {
        const lineLen = g.category.length + g.items.length + 2;
        return sum + Math.ceil(lineLen / (76 * colWidthFactor)) * 13 + 4;
      }, 0);
    }
    for (const e of s.entries) {
      pts += 32; // title + subtitle lines
      if (e.description) {
        pts += Math.ceil(e.description.length / (78 * colWidthFactor)) * 12 + 4;
      }
      for (const b of e.bullets) {
        pts += Math.max(1, Math.ceil(b.text.length / (76 * colWidthFactor))) * 12.5 + 3;
      }
      pts += 5;
    }
    return pts;
  };

  const pageCapacity = 720 * marginBonus;
  const headerPts = tpl.layout === 'two-column' ? 76 : 66;

  let totalHeight: number;
  if (tpl.layout === 'two-column') {
    const mainPts = visible
      .filter((s) => s.column !== 'side')
      .reduce((acc, s) => acc + measureSection(s, 1 - tpl.sideColumnRatio), 0);
    const sidePts = visible
      .filter((s) => s.column === 'side')
      .reduce((acc, s) => acc + measureSection(s, tpl.sideColumnRatio + 0.08), 0);
    totalHeight = headerPts + Math.max(mainPts, sidePts) * scaleFactor;
  } else {
    const allPts = visible.reduce((acc, s) => acc + measureSection(s, 1.0), 0);
    totalHeight = headerPts + allPts * scaleFactor;
  }

  const ratio = Number((totalHeight / pageCapacity).toFixed(2));
  const pages = Math.max(1, Math.ceil(ratio));
  return { ratio, pages, overflowsOnePage: ratio > 1.01 };
}

export interface FitToPageStep {
  nextStyle: CvStyleSettings;
  changed: boolean;
  label: string;
  atMinimumFloor: boolean;
}

/**
 * Progressive non-destructive Fit-to-Page adjuster for Resumes:
 * 1) Tightens spacing & enables compact margins
 * 2) Switches to narrow margins
 * 3) Moves spacing to ultra-tight
 * 4) Steps font size down ONLY to 10pt (never below 10pt!)
 * Never deletes any user content.
 */
export function computeFitToPageStyle(style: CvStyleSettings): FitToPageStep {
  const spacing = style.spacingScale ?? (style.compact ? 'tight' : 'normal');
  const margin = style.marginScale ?? (style.compact ? 'narrow' : 'normal');

  if (!style.compact || spacing === 'normal') {
    return {
      nextStyle: { ...style, compact: true, spacingScale: 'tight' },
      changed: true,
      label: 'Tightened section & bullet spacing',
      atMinimumFloor: false,
    };
  }
  if (margin === 'normal') {
    return {
      nextStyle: { ...style, compact: true, marginScale: 'narrow' },
      changed: true,
      label: 'Narrowed page margins',
      atMinimumFloor: false,
    };
  }
  if (spacing !== 'ultra-tight') {
    return {
      nextStyle: { ...style, compact: true, marginScale: 'narrow', spacingScale: 'ultra-tight' },
      changed: true,
      label: 'Applied ultra-tight vertical spacing',
      atMinimumFloor: false,
    };
  }
  if (style.fontSizePt > 10) {
    return {
      nextStyle: { ...style, compact: true, marginScale: 'narrow', spacingScale: 'ultra-tight', fontSizePt: 10 },
      changed: true,
      label: 'Reduced font size to 10pt minimum',
      atMinimumFloor: true,
    };
  }
  return {
    nextStyle: { ...style, compact: true, marginScale: 'narrow', spacingScale: 'ultra-tight', fontSizePt: Math.max(10, style.fontSizePt) as 10 | 11 },
    changed: false,
    label: 'Already at tightest layout & 10pt minimum font floor',
    atMinimumFloor: true,
  };
}

export interface OnePageSuggestion {
  id: string;
  kind: 'hide-section' | 'shorten-entry';
  label: string;
  detail: string;
  sectionId: string;
}

const LOWER_PRIORITY_FOR_RESUME = new Set([
  'references',
  'interests',
  'languages',
  'volunteering',
  'memberships',
  'posters',
  'peer-review',
  'summary',
  'mentoring',
  'conference-talks',
]);

export function getOnePageSuggestions(cv: CvDocument): OnePageSuggestion[] {
  const visible = cv.sections.filter((s) => s.visible);
  const suggestions: OnePageSuggestion[] = [];

  for (const sec of visible) {
    if (LOWER_PRIORITY_FOR_RESUME.has(sec.type)) {
      suggestions.push({
        id: `hide-${sec.id}`,
        kind: 'hide-section',
        label: `Hide "${sec.title}"`,
        detail: 'Often omitted on a 1-page resume',
        sectionId: sec.id,
      });
    }
  }

  for (const sec of visible) {
    for (const entry of sec.entries) {
      if (entry.bullets.length >= 3) {
        suggestions.push({
          id: `trim-${entry.id}`,
          kind: 'shorten-entry',
          label: `Shorten "${entry.title || sec.title}"`,
          detail: `${entry.bullets.length} bullets — trim to top 2`,
          sectionId: sec.id,
        });
      }
    }
  }

  if (suggestions.length === 0 && visible.length > 0) {
    const longest = [...visible].sort((a, b) => b.entries.length - a.entries.length)[0];
    suggestions.push({
      id: `hide-${longest.id}`,
      kind: 'hide-section',
      label: `Hide or trim "${longest.title}"`,
      detail: `${longest.entries.length} entries`,
      sectionId: longest.id,
    });
  }

  return suggestions.slice(0, 5);
}

const bulletSchema = z.object({
  id: z.string().min(1),
  text: z.string(),
});

const entrySchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  subtitle: z.string().default(''),
  location: z.string().optional(),
  date: z.string().optional(),
  link: z.string().optional(),
  linkLabel: z.string().optional(),
  showDate: z.boolean().default(true),
  showLocation: z.boolean().default(true),
  showLink: z.boolean().default(false),
  bullets: z.array(bulletSchema).default([]),
  description: z.string().optional(),
});

const skillGroupSchema = z.object({
  id: z.string().min(1),
  category: z.string(),
  items: z.string(),
});

const publicationItemSchema = z.object({
  id: z.string().min(1),
  key: z.string().default('ref'),
  type: z.enum(['journal', 'conference', 'workshop', 'preprint', 'book', 'chapter', 'patent', 'thesis', 'other']).default('other'),
  title: z.string(),
  authors: z.array(z.string()).default([]),
  venue: z.string().default(''),
  year: z.number().int().min(1900).max(2100).default(2025),
  month: z.string().optional(),
  volume: z.string().optional(),
  number: z.string().optional(),
  pages: z.string().optional(),
  doi: z.string().optional(),
  url: z.string().optional(),
  note: z.string().optional(),
  rawBibtex: z.string().optional(),
});

const sectionSchema = z.object({
  id: z.string().min(1),
  type: z.enum([
    'summary',
    'education',
    'experience',
    'projects',
    'skills',
    'publications',
    'certifications',
    'awards',
    'languages',
    'volunteering',
    'interests',
    'references',
    'custom',
    'research-interests',
    'research-experience',
    'preprints',
    'patents',
    'conference-talks',
    'posters',
    'grants',
    'fellowships',
    'teaching',
    'mentoring',
    'peer-review',
    'lab-techniques',
    'software-datasets',
    'memberships',
  ]),
  title: z.string(),
  column: z.enum(['main', 'side']).default('main'),
  visible: z.boolean().default(true),
  text: z.string().optional(),
  skillGroups: z.array(skillGroupSchema).optional(),
  entries: z.array(entrySchema).default([]),
});

export const cvDocumentSchema = z.object({
  schemaVersion: z.literal(1).default(1),
  id: z.string().min(1).default('imported-cv'),
  updatedAt: z.string().default(() => new Date().toISOString()),
  documentType: z.enum(['resume', 'academic-cv']).optional(),
  templateId: z.enum(TEMPLATE_IDS as [TemplateId, ...TemplateId[]]).default('jakes'),
  style: z.object({
    font: z.enum(['serif', 'sans', 'modern']).default('serif'),
    accentColor: z.string().regex(/^#[0-9a-fA-F]{3,6}$/).default('#111827'),
    pageSize: z.enum(['letter', 'a4']).default('letter'),
    fontSizePt: z.union([z.literal(9), z.literal(10), z.literal(11)]).default(10),
    compact: z.boolean().default(true),
    spacingScale: z.enum(['normal', 'tight', 'ultra-tight']).optional(),
    marginScale: z.enum(['normal', 'narrow']).optional(),
  }),
  personal: z.object({
    fullName: z.string(),
    headline: z.string().default(''),
    email: z.string().default(''),
    phone: z.string().default(''),
    location: z.string().default(''),
    website: z.string().default(''),
    linkedin: z.string().default(''),
    github: z.string().default(''),
    orcid: z.string().optional(),
    googleScholar: z.string().optional(),
    customLinks: z
      .array(z.object({ id: z.string(), label: z.string(), url: z.string() }))
      .default([]),
  }),
  sections: z.array(sectionSchema),
  publications: z.array(publicationItemSchema).optional(),
  highlightAuthorName: z.string().optional(),
  useBibtex: z.boolean().optional(),
});

export function parseImportedCvJson(raw: string): { ok: true; data: CvDocument } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax. Please check commas, quotes, and brackets.' };
  }
  const result = cvDocumentSchema.safeParse(parsed);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    return {
      ok: false,
      error: `CV schema error at ${firstIssue?.path.join('.') || 'root'}: ${firstIssue?.message || 'invalid field'}.`,
    };
  }
  return { ok: true, data: result.data as CvDocument };
}

export function switchTemplatePreservingContent(cv: CvDocument, nextTemplateId: TemplateId): CvDocument {
  const nextTpl = TEMPLATE_MAP[nextTemplateId];
  const isAcademicOrderTpl =
    nextTpl.id === 'moderncv-academic' ||
    nextTpl.id === 'altacv-academic' ||
    nextTpl.id === 'awesome-phd-cv' ||
    nextTpl.id === 'academic-cv-sangmin' ||
    nextTpl.id === 'academic-cv-hanyixu';

  return {
    ...cv,
    templateId: nextTemplateId,
    updatedAt: new Date().toISOString(),
    sections: isAcademicOrderTpl ? reorderToAcademicOrder(cv.sections) : cv.sections,
    style: {
      ...cv.style,
      accentColor: nextTpl.defaultAccent,
      font: nextTpl.defaultFont,
    },
  };
}
