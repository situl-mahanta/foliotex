import type { ColumnSlot, CvEntry, CvSection, SectionType } from '../types/cv';

export interface SectionCatalogItem {
  type: Exclude<SectionType, 'personal'>;
  label: string;
  description: string;
  defaultColumn: ColumnSlot;
  mode: 'text' | 'groups' | 'entries';
  titlePlaceholder: string;
  subtitlePlaceholder: string;
  allowMultiple: boolean;
  group: 'core' | 'scientist';
}

export const SECTION_CATALOG: SectionCatalogItem[] = [
  // Core sections
  {
    type: 'summary',
    label: 'Summary',
    description: 'Concise professional overview or research objective.',
    defaultColumn: 'main',
    mode: 'text',
    titlePlaceholder: '',
    subtitlePlaceholder: '',
    allowMultiple: false,
    group: 'core',
  },
  {
    type: 'experience',
    label: 'Experience',
    description: 'Work history, internships, and leadership roles.',
    defaultColumn: 'main',
    mode: 'entries',
    titlePlaceholder: 'Role / Title',
    subtitlePlaceholder: 'Company / Organization',
    allowMultiple: true,
    group: 'core',
  },
  {
    type: 'education',
    label: 'Education',
    description: 'Degrees, coursework, GPA, and honors.',
    defaultColumn: 'main',
    mode: 'entries',
    titlePlaceholder: 'Institution / University',
    subtitlePlaceholder: 'Degree & Field of Study',
    allowMultiple: true,
    group: 'core',
  },
  {
    type: 'projects',
    label: 'Projects',
    description: 'Technical builds, open-source work, or case studies.',
    defaultColumn: 'main',
    mode: 'entries',
    titlePlaceholder: 'Project Name',
    subtitlePlaceholder: 'Stack / Role',
    allowMultiple: true,
    group: 'core',
  },
  {
    type: 'skills',
    label: 'Skills',
    description: 'Grouped technical, analytical, and domain skills.',
    defaultColumn: 'side',
    mode: 'groups',
    titlePlaceholder: 'Category',
    subtitlePlaceholder: 'Comma-separated skills',
    allowMultiple: true,
    group: 'core',
  },
  {
    type: 'certifications',
    label: 'Certifications',
    description: 'Licenses, cloud certifications, and credentials.',
    defaultColumn: 'side',
    mode: 'entries',
    titlePlaceholder: 'Certification Name',
    subtitlePlaceholder: 'Issuing Organization',
    allowMultiple: true,
    group: 'core',
  },
  {
    type: 'awards',
    label: 'Awards',
    description: 'Honors, scholarships, and prizes.',
    defaultColumn: 'side',
    mode: 'entries',
    titlePlaceholder: 'Award / Honor',
    subtitlePlaceholder: 'Granting Body',
    allowMultiple: true,
    group: 'core',
  },
  {
    type: 'languages',
    label: 'Languages',
    description: 'Spoken and written language proficiencies.',
    defaultColumn: 'side',
    mode: 'groups',
    titlePlaceholder: 'Language',
    subtitlePlaceholder: 'Proficiency',
    allowMultiple: false,
    group: 'core',
  },
  {
    type: 'volunteering',
    label: 'Volunteering',
    description: 'Community involvement and outreach.',
    defaultColumn: 'main',
    mode: 'entries',
    titlePlaceholder: 'Role / Position',
    subtitlePlaceholder: 'Organization',
    allowMultiple: true,
    group: 'core',
  },
  {
    type: 'interests',
    label: 'Interests',
    description: 'Hobbies or extracurricular focus.',
    defaultColumn: 'side',
    mode: 'groups',
    titlePlaceholder: 'Area',
    subtitlePlaceholder: 'Topics',
    allowMultiple: false,
    group: 'core',
  },
  {
    type: 'custom',
    label: 'Custom section',
    description: 'Free-form entries, notes, or additional credentials.',
    defaultColumn: 'main',
    mode: 'entries',
    titlePlaceholder: 'Entry Title',
    subtitlePlaceholder: 'Subtitle / Context',
    allowMultiple: true,
    group: 'core',
  },

  // Scientist / Academic CV sections (16 requested)
  {
    type: 'research-interests',
    label: 'Research Interests',
    description: 'Core scientific questions, methodologies, and application domains.',
    defaultColumn: 'main',
    mode: 'groups',
    titlePlaceholder: 'Theme',
    subtitlePlaceholder: 'Topics / keywords',
    allowMultiple: false,
    group: 'scientist',
  },
  {
    type: 'research-experience',
    label: 'Research Experience',
    description: 'Lab appointments, postdocs, graduate research, and PI roles.',
    defaultColumn: 'main',
    mode: 'entries',
    titlePlaceholder: 'Position / Role',
    subtitlePlaceholder: 'Lab / Department / Institution',
    allowMultiple: true,
    group: 'scientist',
  },
  {
    type: 'publications',
    label: 'Publications',
    description: 'Peer-reviewed journals, conferences, and book chapters (supports BibTeX/DOI/ORCID).',
    defaultColumn: 'main',
    mode: 'entries',
    titlePlaceholder: 'Paper Title',
    subtitlePlaceholder: 'Authors — Venue',
    allowMultiple: true,
    group: 'scientist',
  },
  {
    type: 'preprints',
    label: 'Preprints',
    description: 'Manuscripts under review, arXiv, bioRxiv, or medRxiv deposits.',
    defaultColumn: 'main',
    mode: 'entries',
    titlePlaceholder: 'Manuscript Title',
    subtitlePlaceholder: 'Authors — Repository (e.g. arXiv:2501.01234)',
    allowMultiple: true,
    group: 'scientist',
  },
  {
    type: 'patents',
    label: 'Patents',
    description: 'Granted patents and pending patent applications.',
    defaultColumn: 'main',
    mode: 'entries',
    titlePlaceholder: 'Patent Title',
    subtitlePlaceholder: 'Inventors · Patent No. / Status',
    allowMultiple: true,
    group: 'scientist',
  },
  {
    type: 'conference-talks',
    label: 'Conference Talks',
    description: 'Invited talks, keynotes, seminars, and oral presentations.',
    defaultColumn: 'main',
    mode: 'entries',
    titlePlaceholder: 'Talk Title',
    subtitlePlaceholder: 'Conference / Seminar / Role',
    allowMultiple: true,
    group: 'scientist',
  },
  {
    type: 'posters',
    label: 'Posters',
    description: 'Poster presentations at symposia and conferences.',
    defaultColumn: 'main',
    mode: 'entries',
    titlePlaceholder: 'Poster Title',
    subtitlePlaceholder: 'Authors — Conference',
    allowMultiple: true,
    group: 'scientist',
  },
  {
    type: 'grants',
    label: 'Grants and Funding',
    description: 'Awarded grants, subcontracts, role (PI/Co-PI), and funding amounts.',
    defaultColumn: 'main',
    mode: 'entries',
    titlePlaceholder: 'Grant Title / Agency',
    subtitlePlaceholder: 'Role (PI / Co-PI) · Award Amount',
    allowMultiple: true,
    group: 'scientist',
  },
  {
    type: 'fellowships',
    label: 'Fellowships',
    description: 'Competitive research fellowships and doctoral scholarships.',
    defaultColumn: 'side',
    mode: 'entries',
    titlePlaceholder: 'Fellowship Name',
    subtitlePlaceholder: 'Sponsoring Organization',
    allowMultiple: true,
    group: 'scientist',
  },
  {
    type: 'teaching',
    label: 'Teaching',
    description: 'Courses taught, guest lectures, curriculum design, and TA roles.',
    defaultColumn: 'main',
    mode: 'entries',
    titlePlaceholder: 'Course Code & Title',
    subtitlePlaceholder: 'Role (Instructor / TA) — Institution',
    allowMultiple: true,
    group: 'scientist',
  },
  {
    type: 'mentoring',
    label: 'Mentoring',
    description: 'PhD/MS/undergraduate mentees, thesis advising, and summer interns.',
    defaultColumn: 'main',
    mode: 'entries',
    titlePlaceholder: 'Mentee Group / Program',
    subtitlePlaceholder: 'Institution / Current Placement',
    allowMultiple: true,
    group: 'scientist',
  },
  {
    type: 'peer-review',
    label: 'Peer Review and Service',
    description: 'Journal reviewing, program committees, panels, and departmental service.',
    defaultColumn: 'main',
    mode: 'entries',
    titlePlaceholder: 'Role (Reviewer / PC Member / Chair)',
    subtitlePlaceholder: 'Journals, Conferences, or Committees',
    allowMultiple: true,
    group: 'scientist',
  },
  {
    type: 'lab-techniques',
    label: 'Lab Techniques',
    description: 'Experimental methods, instrumentation, assays, and wet/dry lab protocols.',
    defaultColumn: 'side',
    mode: 'groups',
    titlePlaceholder: 'Domain',
    subtitlePlaceholder: 'Techniques / instruments',
    allowMultiple: true,
    group: 'scientist',
  },
  {
    type: 'software-datasets',
    label: 'Software and Datasets',
    description: 'Open-source packages, benchmarks, repositories, and public datasets.',
    defaultColumn: 'main',
    mode: 'entries',
    titlePlaceholder: 'Package / Dataset Name',
    subtitlePlaceholder: 'Language / DOI / License',
    allowMultiple: true,
    group: 'scientist',
  },
  {
    type: 'memberships',
    label: 'Memberships',
    description: 'Scientific societies and professional associations.',
    defaultColumn: 'side',
    mode: 'groups',
    titlePlaceholder: 'Society / Org',
    subtitlePlaceholder: 'Role / Years',
    allowMultiple: false,
    group: 'scientist',
  },
  {
    type: 'references',
    label: 'References',
    description: 'Academic or professional referees.',
    defaultColumn: 'side',
    mode: 'entries',
    titlePlaceholder: 'Full Name',
    subtitlePlaceholder: 'Title, Institution',
    allowMultiple: false,
    group: 'scientist',
  },
];

export const SECTION_CATALOG_MAP = SECTION_CATALOG.reduce(
  (acc, item) => {
    acc[item.type] = item;
    return acc;
  },
  {} as Record<Exclude<SectionType, 'personal'>, SectionCatalogItem>,
);

export const ACADEMIC_SECTION_ORDER: Exclude<SectionType, 'personal'>[] = [
  'summary',
  'research-interests',
  'education',
  'research-experience',
  'experience',
  'publications',
  'preprints',
  'patents',
  'grants',
  'fellowships',
  'awards',
  'conference-talks',
  'posters',
  'teaching',
  'mentoring',
  'peer-review',
  'software-datasets',
  'projects',
  'lab-techniques',
  'skills',
  'memberships',
  'certifications',
  'languages',
  'volunteering',
  'interests',
  'references',
  'custom',
];

let counter = 100;
export function createId(prefix = 'id'): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createEmptyEntry(type: Exclude<SectionType, 'personal'>): CvEntry {
  const catalog = SECTION_CATALOG_MAP[type];
  return {
    id: createId('entry'),
    title: catalog.titlePlaceholder || 'New entry',
    subtitle: catalog.subtitlePlaceholder || '',
    location: '',
    date:
      type === 'publications' || type === 'preprints' || type === 'posters' || type === 'conference-talks' || type === 'patents'
        ? '2026'
        : '2024 -- Present',
    link: '',
    linkLabel: '',
    showDate: type !== 'references',
    showLocation:
      type === 'experience' ||
      type === 'research-experience' ||
      type === 'education' ||
      type === 'volunteering' ||
      type === 'conference-talks' ||
      type === 'posters' ||
      type === 'teaching',
    showLink:
      type === 'projects' ||
      type === 'publications' ||
      type === 'preprints' ||
      type === 'patents' ||
      type === 'software-datasets' ||
      type === 'certifications',
    bullets:
      type === 'references' || type === 'publications' || type === 'preprints' || type === 'posters'
        ? []
        : [
            {
              id: createId('bullet'),
              text: 'Describe impact, measurable outcome, or key contribution.',
            },
          ],
    description: type === 'references' ? 'Email or phone available upon request.' : undefined,
  };
}

export function createDefaultSection(
  type: Exclude<SectionType, 'personal'>,
  columnOverride?: ColumnSlot,
): CvSection {
  const catalog = SECTION_CATALOG_MAP[type];
  const column = columnOverride ?? catalog.defaultColumn;

  if (catalog.mode === 'text') {
    return {
      id: createId('sec'),
      type,
      title: catalog.label,
      column,
      visible: true,
      text: 'Write a concise 2--3 sentence summary highlighting your domain focus, core strengths, and notable outcomes.',
      entries: [],
    };
  }

  if (catalog.mode === 'groups') {
    return {
      id: createId('sec'),
      type,
      title: catalog.label,
      column,
      visible: true,
      skillGroups: [
        {
          id: createId('grp'),
          category:
            type === 'languages'
              ? 'English'
              : type === 'interests'
                ? 'Focus'
                : type === 'research-interests'
                  ? 'Core Areas'
                  : type === 'lab-techniques'
                    ? 'Methods'
                    : type === 'memberships'
                      ? 'Professional Society'
                      : 'Core',
          items:
            type === 'languages'
              ? 'Native / Bilingual'
              : type === 'interests'
                ? 'Typography, distributed systems, alpine hiking'
                : type === 'research-interests'
                  ? 'Causal inference, computational genomics, scientific ML'
                  : type === 'lab-techniques'
                    ? 'CRISPR-Cas9, RNA-seq, Flow Cytometry, LC-MS/MS'
                    : type === 'memberships'
                      ? 'Member (2022 -- Present)'
                      : 'TypeScript, Python, PostgreSQL, React',
        },
      ],
      entries: [],
    };
  }

  return {
    id: createId('sec'),
    type,
    title: type === 'custom' ? 'Custom Section' : catalog.label,
    column,
    visible: true,
    entries: [createEmptyEntry(type)],
  };
}
