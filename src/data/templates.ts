import rawCatalog from '../../templates.json';
import type {
  AtsRisk,
  FontOption,
  LatexEngine,
  RejectedTemplate,
  TemplateCategory,
  TemplateDefinition,
  TemplateId,
} from '../types/cv';

interface RawTemplate {
  id: TemplateId;
  name: string;
  shortName: string;
  family: string;
  styleVariant: string;
  tagline: string;
  author: string;
  sourceUrl: string;
  originalRepo: string;
  license: string;
  licenseName: string;
  licenseUrl: string;
  separateContentTerms: string | null;
  licenseNotice: string;
  engine: LatexEngine;
  layout: 'one-column' | 'two-column';
  atsRisk: AtsRisk;
  atsNote: string;
  categories: TemplateCategory[];
  defaultAccent: string;
  accentSwatches: string[];
  defaultFont: FontOption;
  sideColumnRatio: number;
  sideColumnPosition: 'left' | 'right' | 'none';
  clsFilename: string | null;
}

export const TEMPLATES: TemplateDefinition[] = (rawCatalog.templates as RawTemplate[]).map((t) => ({
  ...t,
  originalUrl: t.sourceUrl,
  licenseShort: t.license,
  engineHint: t.engine.toLowerCase(),
}));

export const REJECTED_TEMPLATES: RejectedTemplate[] = rawCatalog.rejected as RejectedTemplate[];

export const TEMPLATE_MAP: Record<TemplateId, TemplateDefinition> = TEMPLATES.reduce(
  (acc, t) => {
    acc[t.id] = t;
    return acc;
  },
  {} as Record<TemplateId, TemplateDefinition>,
);

export const TEMPLATE_IDS: TemplateId[] = TEMPLATES.map((t) => t.id);

export const TEMPLATE_FILTERS: { id: 'all' | TemplateCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'scientist', label: 'Scientist / Academic' },
  { id: 'academic', label: 'Academic' },
  { id: 'software', label: 'Software' },
  { id: 'business', label: 'Business' },
  { id: 'creative', label: 'Creative' },
  { id: 'one-page', label: 'One-page' },
  { id: 'two-column', label: 'Two-column' },
];
