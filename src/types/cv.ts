export type DocumentType = 'resume' | 'academic-cv';

export type TemplateId =
  | 'jakes'
  | 'sb2nov'
  | 'latexcv-classic'
  | 'latexcv-modern'
  | 'latexcv-twocol'
  | 'latexcv-sidebar'
  | 'deedy'
  | 'awesome'
  | 'moderncv-casual'
  | 'moderncv-classic'
  | 'moderncv-oldstyle'
  | 'moderncv-banking'
  | 'moderncv-fancy'
  | 'altacv'
  | 'yaac'
  | 'twentyseconds'
  | 'limecv'
  | 'autocv'
  | 'awesome-phd-cv'
  | 'awesome-phd-resume'
  | 'academic-cv-sangmin'
  | 'academic-cv-hanyixu'
  | 'moderncv-academic'
  | 'altacv-academic';

export type LatexEngine = 'pdfLaTeX' | 'XeLaTeX' | 'LuaLaTeX';
export type AtsRisk = 'low' | 'high';

export type TemplateCategory =
  | 'academic'
  | 'scientist'
  | 'software'
  | 'business'
  | 'creative'
  | 'one-page'
  | 'two-column';

export type SectionType =
  | 'personal'
  | 'summary'
  | 'education'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'publications'
  | 'certifications'
  | 'awards'
  | 'languages'
  | 'volunteering'
  | 'interests'
  | 'references'
  | 'custom'
  // Scientist / Academic CV sections
  | 'research-interests'
  | 'research-experience'
  | 'preprints'
  | 'patents'
  | 'conference-talks'
  | 'posters'
  | 'grants'
  | 'fellowships'
  | 'teaching'
  | 'mentoring'
  | 'peer-review'
  | 'lab-techniques'
  | 'software-datasets'
  | 'memberships';

export type ColumnSlot = 'main' | 'side';

export type FontOption = 'serif' | 'sans' | 'modern';
export type PageSize = 'letter' | 'a4';
export type SpacingScale = 'normal' | 'tight' | 'ultra-tight';
export type MarginScale = 'normal' | 'narrow';

export type PublicationType =
  | 'journal'
  | 'conference'
  | 'workshop'
  | 'preprint'
  | 'book'
  | 'chapter'
  | 'patent'
  | 'thesis'
  | 'other';

export interface PublicationItem {
  id: string;
  key: string;
  type: PublicationType;
  title: string;
  authors: string[];
  venue: string;
  year: number;
  month?: string;
  volume?: string;
  number?: string;
  pages?: string;
  doi?: string;
  url?: string;
  note?: string;
  rawBibtex?: string;
}

export interface CustomLink {
  id: string;
  label: string;
  url: string;
}

export interface PersonalDetails {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
  github: string;
  orcid?: string;
  googleScholar?: string;
  customLinks: CustomLink[];
}

export interface BulletItem {
  id: string;
  text: string;
}

export interface CvEntry {
  id: string;
  title: string;
  subtitle: string;
  location?: string;
  date?: string;
  link?: string;
  linkLabel?: string;
  showDate: boolean;
  showLocation: boolean;
  showLink: boolean;
  bullets: BulletItem[];
  description?: string;
}

export interface SkillGroup {
  id: string;
  category: string;
  items: string;
}

export interface CvSection {
  id: string;
  type: Exclude<SectionType, 'personal'>;
  title: string;
  column: ColumnSlot;
  visible: boolean;
  text?: string;
  skillGroups?: SkillGroup[];
  entries: CvEntry[];
}

export interface CvStyleSettings {
  font: FontOption;
  accentColor: string;
  pageSize: PageSize;
  fontSizePt: 9 | 10 | 11;
  compact: boolean;
  spacingScale?: SpacingScale;
  marginScale?: MarginScale;
}

export interface CvDocument {
  schemaVersion: 1;
  id: string;
  updatedAt: string;
  documentType?: DocumentType;
  templateId: TemplateId;
  style: CvStyleSettings;
  personal: PersonalDetails;
  sections: CvSection[];
  publications?: PublicationItem[];
  highlightAuthorName?: string;
  useBibtex?: boolean;
}

export interface TemplateDefinition {
  id: TemplateId;
  name: string;
  shortName: string;
  family: string;
  styleVariant: string;
  tagline: string;
  author: string;
  sourceUrl: string;
  originalUrl: string;
  originalRepo: string;
  license: string;
  licenseShort: string;
  licenseName: string;
  licenseUrl: string;
  separateContentTerms: string | null;
  licenseNotice: string;
  engine: LatexEngine;
  engineHint: string;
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

export interface RejectedTemplate {
  name: string;
  author: string;
  sourceUrl: string;
  license: string;
  reason: string;
}

export interface LatexBundleFile {
  filename: string;
  content: string;
  kind: 'tex' | 'cls' | 'bib' | 'license' | 'readme';
}

export interface LatexBundle {
  mainTex: string;
  files: LatexBundleFile[];
  template: TemplateDefinition;
}
