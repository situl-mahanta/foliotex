import type { CvDocument, CvEntry, CvSection, FontOption, LatexBundle, LatexBundleFile } from '../types/cv';
import { TEMPLATE_MAP } from '../data/templates';
import { escapeLatex, escapeLatexUrl, formatDisplayUrl, hexToLatexRgb } from '../utils/latexEscape';
import {
  formatAuthorsLatex,
  formatPublicationVenueText,
  generateBibtexFile,
  groupPublicationsByType,
  normalizeOrcid,
} from '../utils/publications';
import { getClsFileForTemplate } from './clsFiles';

function getFontPreamble(font: FontOption): string {
  switch (font) {
    case 'sans':
      return '\\renewcommand{\\familydefault}{\\sfdefault}';
    case 'modern':
      return '\\usepackage{charter}';
    case 'serif':
    default:
      return '\\usepackage{lmodern}';
  }
}

function getEffectiveMargin(cv: CvDocument, normal: string, compactDefault: string, narrow: string): string {
  if (cv.style.marginScale === 'narrow') return narrow;
  if (cv.style.marginScale === 'normal') return cv.style.compact ? compactDefault : normal;
  return cv.style.compact ? compactDefault : normal;
}

function getEffectiveSpacing(cv: CvDocument): 'normal' | 'tight' | 'ultra-tight' {
  if (cv.style.spacingScale) return cv.style.spacingScale;
  return cv.style.compact ? 'tight' : 'normal';
}

function getSpacingPreamble(cv: CvDocument): string {
  const mode = getEffectiveSpacing(cv);
  if (mode === 'ultra-tight') {
    return '\\linespread{0.93}\n\\setlength{\\parskip}{1pt}';
  }
  if (mode === 'tight') {
    return '\\linespread{0.97}\n\\setlength{\\parskip}{2pt}';
  }
  return '\\linespread{1.05}\n\\setlength{\\parskip}{3pt}';
}

function getItemsepValue(cv: CvDocument): string {
  const mode = getEffectiveSpacing(cv);
  if (mode === 'ultra-tight') return '0.5pt';
  if (mode === 'tight') return '1pt';
  return '2pt';
}

function buildContactItems(cv: CvDocument): string[] {
  const { personal } = cv;
  const items: string[] = [];
  if (personal.phone.trim()) items.push(escapeLatex(personal.phone.trim()));
  if (personal.email.trim()) {
    const emailUrl = escapeLatexUrl(`mailto:${personal.email.trim()}`);
    items.push(`\\href{${emailUrl}}{${escapeLatex(personal.email.trim())}}`);
  }
  if (personal.location.trim()) items.push(escapeLatex(personal.location.trim()));
  if (personal.orcid?.trim()) {
    const orcidId = normalizeOrcid(personal.orcid);
    const orcidUrl = escapeLatexUrl(`https://orcid.org/${orcidId}`);
    if (orcidUrl) items.push(`\\href{${orcidUrl}}{ORCID: ${escapeLatex(orcidId)}}`);
  }
  if (personal.googleScholar?.trim()) {
    const scholarUrl = escapeLatexUrl(personal.googleScholar.trim());
    if (scholarUrl) items.push(`\\href{${scholarUrl}}{Google Scholar}`);
  }
  const linkFields = [
    personal.website,
    personal.linkedin,
    personal.github,
    ...personal.customLinks.map((l) => l.url),
  ];
  linkFields.forEach((raw, idx) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const customLabel =
      idx >= 3 ? personal.customLinks[idx - 3]?.label?.trim() || formatDisplayUrl(trimmed) : formatDisplayUrl(trimmed);
    const url = escapeLatexUrl(trimmed);
    if (url) items.push(`\\href{${url}}{${escapeLatex(customLabel)}}`);
  });
  return items;
}

function visibleSections(cv: CvDocument): CvSection[] {
  return cv.sections.filter((s) => s.visible);
}

function getPaperOption(cv: CvDocument): string {
  return cv.style.pageSize === 'a4' ? 'a4paper' : 'letterpaper';
}

function renderEntryLinkSuffix(entry: CvEntry): string {
  if (!entry.showLink || !entry.link?.trim()) return '';
  const url = escapeLatexUrl(entry.link);
  if (!url) return '';
  const label = entry.linkLabel?.trim() || formatDisplayUrl(entry.link);
  return ` $|$ \\href{${url}}{\\underline{${escapeLatex(label)}}}`;
}

function renderEntryTitle(entry: CvEntry): string {
  return `${escapeLatex(entry.title)}${renderEntryLinkSuffix(entry)}`;
}

function isParagraphSection(sec: CvSection): boolean {
  return (sec.type === 'summary' || sec.type === 'research-interests') && Boolean(sec.text?.trim());
}

function hasStructuredPublications(cv: CvDocument, sec: CvSection): boolean {
  return sec.type === 'publications' && (cv.publications?.length ?? 0) > 0;
}

function renderStructuredPublicationsLatex(cv: CvDocument, itemsep: string): string {
  const pubs = cv.publications ?? [];
  if (pubs.length === 0) return '';
  const highlightName = cv.highlightAuthorName?.trim() || cv.personal.fullName || '';
  const groups = groupPublicationsByType(pubs);

  const blocks = groups.map((group) => {
    const items = group.items
      .map((pub) => {
        const authors = pub.authors.length > 0 ? `${formatAuthorsLatex(pub.authors, highlightName)}. ` : '';
        const title = `\\textbf{${escapeLatex(pub.title)}}.`;
        const venueRaw = formatPublicationVenueText(pub);
        const venue = venueRaw ? ` \\textit{${escapeLatex(venueRaw)}},` : '';
        const year = ` ${pub.year}.`;
        const doiPart = pub.doi?.trim()
          ? ` \\href{${escapeLatexUrl(`https://doi.org/${pub.doi.trim()}`)}}{\\underline{doi:${escapeLatex(pub.doi.trim())}}}.`
          : pub.url?.trim()
            ? ` \\href{${escapeLatexUrl(pub.url.trim())}}{\\underline{Link}}.`
            : '';
        const notePart = pub.note?.trim() ? ` {\\small\\textit{(${escapeLatex(pub.note.trim())})}}` : '';
        const citeComment = cv.useBibtex && pub.key ? ` % bibkey: ${pub.key}` : '';
        return `  \\item ${authors}${title}${venue}${year}${doiPart}${notePart}${citeComment}`;
      })
      .join('\n');

    return `\\textbf{\\small ${escapeLatex(group.label)}}\n\\begin{enumerate}[leftmargin=18pt, itemsep=${itemsep}, topsep=2pt, parsep=0pt]\\small\n${items}\n\\end{enumerate}`;
  });

  const bibNote = cv.useBibtex
    ? `% Structured bibliography database exported to references.bib (${pubs.length} entries)\n`
    : '';
  return bibNote + blocks.join('\n\\vspace{2pt}\n');
}

function renderLicenseCommentHeader(cv: CvDocument): string {
  const tpl = TEMPLATE_MAP[cv.templateId];
  const hasBib = (cv.publications?.length ?? 0) > 0;
  const lines = [
    `% Generated by FolioTeX`,
    `% Document Type: ${cv.documentType === 'academic-cv' ? 'Scientist / Academic CV (multi-page)' : 'Resume (strictly one-page target)'}`,
    `% Template: ${tpl.name} (${tpl.originalRepo})`,
    `% Source: ${tpl.sourceUrl}`,
    `% Author: ${tpl.author}`,
    `% License: ${tpl.licenseName} (${tpl.licenseUrl})`,
    `% Recommended Engine: ${tpl.engine}`,
    `% ATS Compatibility: ${tpl.atsRisk === 'high' ? 'Higher risk (two-column)' : 'Low risk (single-column)'} -- ${tpl.atsNote}`,
    `% Notice: ${tpl.licenseNotice}`,
  ];
  if (hasBib) {
    lines.push(`% Bibliography: references.bib included in bundle (${cv.publications?.length ?? 0} entries)`);
  }
  if (tpl.separateContentTerms) {
    lines.push(`% Separate Content Terms: ${tpl.separateContentTerms}`);
  }
  lines.push('');
  return lines.join('\n');
}

function renderStandardBulletList(entry: CvEntry, envName: string): string {
  const bullets = entry.bullets
    .filter((b) => b.text.trim())
    .map((b) => `  \\item ${escapeLatex(b.text.trim())}`)
    .join('\n');
  return bullets ? `\n\\begin{${envName}}\n${bullets}\n\\end{${envName}}` : '\n\\vspace{3pt}';
}

function renderMacroSections(
  cv: CvDocument,
  sections: CvSection[],
  sectionMacro: string,
  entryMacro: string,
  listEnv: string,
  skillStyle: 'stack' | 'dash' | 'colon' = 'colon',
): string {
  const itemsep = getItemsepValue(cv);
  return sections
    .map((sec) => {
      const heading = `\\${sectionMacro}{${escapeLatex(sec.title)}}`;
      if (isParagraphSection(sec)) {
        return `${heading}\n{\\small ${escapeLatex(sec.text!.trim())}}\\\\[4pt]`;
      }
      if (hasStructuredPublications(cv, sec)) {
        return `${heading}\n${renderStructuredPublicationsLatex(cv, itemsep)}`;
      }
      if (sec.skillGroups && sec.skillGroups.length > 0) {
        const rows = sec.skillGroups
          .filter((g) => g.category.trim() || g.items.trim())
          .map((g) => {
            if (skillStyle === 'stack') {
              return `{\\small\\textbf{${escapeLatex(g.category)}}:\\\\ ${escapeLatex(g.items)}}\\\\[4pt]`;
            }
            if (skillStyle === 'dash') {
              return `{\\small\\textbf{${escapeLatex(g.category)}} --- ${escapeLatex(g.items)}}\\\\[3pt]`;
            }
            return `{\\small\\textbf{${escapeLatex(g.category)}}: ${escapeLatex(g.items)}}\\\\[2pt]`;
          })
          .join('\n');
        return `${heading}\n${rows}`;
      }
      if (sec.entries.length === 0) return `${heading}\n% (Empty)`;
      return (
        `${heading}\n` +
        sec.entries
          .map((e) => {
            const d = e.showDate && e.date?.trim() ? escapeLatex(e.date.trim()) : '';
            const loc = e.showLocation && e.location?.trim() ? escapeLatex(e.location.trim()) : '';
            const desc = e.description?.trim() ? `{\\small\\textit{${escapeLatex(e.description.trim())}}}\\\\` : '';
            return `\\${entryMacro}{${renderEntryTitle(e)}}{${d}}{${escapeLatex(e.subtitle)}}{${loc}}\n${desc}${renderStandardBulletList(e, listEnv)}`;
          })
          .join('\n\n')
      );
    })
    .join('\n\n');
}

/* -------------------------------------------------------------------------- */
/* 1. Jake's Resume (MIT License, single-column ATS layout)                   */
/* -------------------------------------------------------------------------- */
export function generateJakesResume(cv: CvDocument): string {
  const accent = hexToLatexRgb(cv.style.accentColor, '111827');
  const paper = getPaperOption(cv);
  const contact = buildContactItems(cv).join(' $|$ ');
  const size = `${cv.style.fontSizePt}pt`;
  const margin = getEffectiveMargin(cv, '0.62in', '0.48in', '0.38in');
  const itemsep = getItemsepValue(cv);

  const sectionBlocks = visibleSections(cv)
    .map((sec) => {
      const heading = `\\section{${escapeLatex(sec.title)}}`;

      if (isParagraphSection(sec)) {
        return `${heading}\n\\small{${escapeLatex(sec.text!.trim())}}`;
      }

      if (hasStructuredPublications(cv, sec)) {
        return `${heading}\n${renderStructuredPublicationsLatex(cv, itemsep)}`;
      }

      if (sec.skillGroups && sec.skillGroups.length > 0) {
        const rows = sec.skillGroups
          .filter((g) => g.category.trim() || g.items.trim())
          .map((g) => `  \\textbf{${escapeLatex(g.category)}}{: ${escapeLatex(g.items)}} \\\\`)
          .join('\n');
        return `${heading}\n\\begin{itemize}[leftmargin=0.15in, label={}, itemsep=${itemsep}]\n  \\small{\\item{\n${rows}\n  }}\n\\end{itemize}`;
      }

      if (sec.entries.length === 0) return `${heading}\n% (No entries added yet)`;

      const items = sec.entries
        .map((entry) => {
          const dateStr = entry.showDate && entry.date?.trim() ? escapeLatex(entry.date.trim()) : '';
          const locStr = entry.showLocation && entry.location?.trim() ? escapeLatex(entry.location.trim()) : '';
          const header = `  \\resumeSubheading\n    {${renderEntryTitle(entry)}}{${dateStr}}\n    {${escapeLatex(entry.subtitle)}}{${locStr}}`;
          const desc = entry.description?.trim()
            ? `\n  \\small{\\textit{${escapeLatex(entry.description.trim())}}}`
            : '';
          const bullets = entry.bullets
            .filter((b) => b.text.trim())
            .map((b) => `      \\resumeItem{${escapeLatex(b.text.trim())}}`)
            .join('\n');
          const bulletBlock = bullets
            ? `\n    \\resumeItemListStart\n${bullets}\n    \\resumeItemListEnd`
            : '';
          return `${header}${desc}${bulletBlock}`;
        })
        .join('\n\n');

      return `${heading}\n  \\resumeSubHeadingListStart\n${items}\n  \\resumeSubHeadingListEnd`;
    })
    .join('\n\n');

  return `${renderLicenseCommentHeader(cv)}\\documentclass[${paper},${size}]{article}

\\usepackage[empty]{fullpage}
\\usepackage{titlesec}
\\usepackage[usenames,dvipsnames]{color}
\\usepackage{xcolor}
\\usepackage{enumitem}
\\usepackage[hidelinks]{hyperref}
\\usepackage{fancyhdr}
\\usepackage[english]{babel}
\\usepackage{tabularx}
\\usepackage[margin=${margin}]{geometry}
${getFontPreamble(cv.style.font)}
${getSpacingPreamble(cv)}

\\definecolor{cvaccent}{HTML}{${accent}}
\\pagestyle{fancy}
\\fancyhf{}
\\fancyfoot{}
\\renewcommand{\\headrulewidth}{0pt}
\\renewcommand{\\footrulewidth}{0pt}
\\urlstyle{same}
\\raggedbottom
\\raggedright
\\setlength{\\tabcolsep}{0in}

\\titleformat{\\section}{
  \\vspace{-4pt}\\scshape\\raggedright\\large\\color{cvaccent}
}{}{0em}{}[\\color{cvaccent}\\titlerule \\vspace{-5pt}]

\\newcommand{\\resumeItem}[1]{\\item\\small{{#1 \\vspace{-2pt}}}}
\\newcommand{\\resumeSubheading}[4]{
  \\vspace{-2pt}\\item
    \\begin{tabular*}{0.97\\textwidth}[t]{l@{\\extracolsep{\\fill}}r}
      \\textbf{#1} & #2 \\\\
      \\textit{\\small#3} & \\textit{\\small #4} \\\\
    \\end{tabular*}\\vspace{-7pt}
}
\\newcommand{\\resumeSubHeadingListStart}{\\begin{itemize}[leftmargin=0.15in, label={}, itemsep=${itemsep}]}
\\newcommand{\\resumeSubHeadingListEnd}{\\end{itemize}}
\\newcommand{\\resumeItemListStart}{\\begin{itemize}[leftmargin=0.18in, itemsep=${itemsep}]}
\\newcommand{\\resumeItemListEnd}{\\end{itemize}\\vspace{-5pt}}

\\begin{document}

\\begin{center}
  {\\Huge\\scshape\\color{cvaccent} ${escapeLatex(cv.personal.fullName)}} \\\\ \\vspace{2pt}
  ${cv.personal.headline.trim() ? `{\\small ${escapeLatex(cv.personal.headline.trim())}} \\\\ \\vspace{2pt}` : ''}
  \\small ${contact}
\\end{center}

${sectionBlocks}

\\end{document}
`;
}

/* -------------------------------------------------------------------------- */
/* 2. sb2nov Resume (MIT License, minimalist engineering single-column)       */
/* -------------------------------------------------------------------------- */
export function generateSb2novResume(cv: CvDocument): string {
  const accent = hexToLatexRgb(cv.style.accentColor, '0F172A');
  const paper = getPaperOption(cv);
  const size = `${cv.style.fontSizePt}pt`;
  const margin = getEffectiveMargin(cv, '0.62in', '0.48in', '0.38in');
  const itemsep = getItemsepValue(cv);
  const contactItems = buildContactItems(cv);
  const leftContact = contactItems.slice(0, Math.ceil(contactItems.length / 2)).join(' \\\\ ');
  const rightContact = contactItems.slice(Math.ceil(contactItems.length / 2)).join(' \\\\ ');

  const sectionBlocks = visibleSections(cv)
    .map((sec) => {
      const heading = `\\section{${escapeLatex(sec.title)}}`;
      if (isParagraphSection(sec)) {
        return `${heading}\n{\\small ${escapeLatex(sec.text!.trim())}}`;
      }
      if (hasStructuredPublications(cv, sec)) {
        return `${heading}\n${renderStructuredPublicationsLatex(cv, itemsep)}`;
      }
      if (sec.skillGroups && sec.skillGroups.length > 0) {
        const rows = sec.skillGroups
          .filter((g) => g.category.trim() || g.items.trim())
          .map((g) => `  \\textbf{${escapeLatex(g.category)}}: ${escapeLatex(g.items)} \\\\`)
          .join('\n');
        return `${heading}\n\\begin{itemize}[leftmargin=0.14in, label={}]\n  \\small{\\item{\n${rows}\n  }}\n\\end{itemize}`;
      }
      if (sec.entries.length === 0) return `${heading}\n% (Empty)`;
      const items = sec.entries
        .map((e) => {
          const d = e.showDate && e.date?.trim() ? escapeLatex(e.date.trim()) : '';
          const loc = e.showLocation && e.location?.trim() ? escapeLatex(e.location.trim()) : '';
          const desc = e.description?.trim() ? `\n  \\small{\\textit{${escapeLatex(e.description.trim())}}}` : '';
          const bullets = e.bullets
            .filter((b) => b.text.trim())
            .map((b) => `      \\item \\small{${escapeLatex(b.text.trim())}}`)
            .join('\n');
          const list = bullets
            ? `\n    \\begin{itemize}[leftmargin=0.18in, itemsep=${itemsep}, topsep=2pt]\n${bullets}\n    \\end{itemize}`
            : '';
          return `  \\sbentry{${renderEntryTitle(e)}}{${loc}}{${escapeLatex(e.subtitle)}}{${d}}${desc}${list}`;
        })
        .join('\n\n');
      return `${heading}\n\\begin{itemize}[leftmargin=0.12in, label={}]\n${items}\n\\end{itemize}`;
    })
    .join('\n\n');

  return `${renderLicenseCommentHeader(cv)}\\documentclass[${paper},${size}]{article}

\\usepackage[empty]{fullpage}
\\usepackage{titlesec}
\\usepackage{xcolor}
\\usepackage{enumitem}
\\usepackage[hidelinks]{hyperref}
\\usepackage{tabularx}
\\usepackage[margin=${margin}]{geometry}
${getFontPreamble(cv.style.font)}
${getSpacingPreamble(cv)}

\\definecolor{sbaccent}{HTML}{${accent}}
\\pagestyle{empty}
\\raggedbottom
\\raggedright
\\setlength{\\tabcolsep}{0in}

\\titleformat{\\section}{
  \\vspace{-4pt}\\bfseries\\uppercase\\raggedright\\normalsize\\color{sbaccent}
}{}{0em}{}[\\color{sbaccent}\\titlerule \\vspace{-4pt}]

\\newcommand{\\sbentry}[4]{
  \\vspace{-1pt}\\item
    \\begin{tabular*}{0.98\\textwidth}[t]{l@{\\extracolsep{\\fill}}r}
      \\textbf{#1} & \\small #2 \\\\
      \\textit{\\small #3} & \\textit{\\small #4} \\\\
    \\end{tabular*}\\vspace{-5pt}
}

\\begin{document}

\\begin{tabular*}{\\textwidth}{l@{\\extracolsep{\\fill}}r}
  \\textbf{\\LARGE\\color{sbaccent} ${escapeLatex(cv.personal.fullName)}} & \\small ${rightContact || ''} \\\\
  ${cv.personal.headline.trim() ? `\\small\\textit{${escapeLatex(cv.personal.headline.trim())}}` : ''} & \\small ${leftContact || ''} \\\\
\\end{tabular*}
\\vspace{4pt}

${sectionBlocks}

\\end{document}
`;
}

/* -------------------------------------------------------------------------- */
/* 3. latexcv family (MIT License, 4 layouts: classic/modern/twocol/sidebar)  */
/* -------------------------------------------------------------------------- */
export function generateLatexcvResume(cv: CvDocument): string {
  const tpl = TEMPLATE_MAP[cv.templateId];
  const variant = tpl.styleVariant;
  const accent = hexToLatexRgb(cv.style.accentColor, '1E293B');
  const paper = getPaperOption(cv);
  const size = `${cv.style.fontSizePt}pt`;
  const margin = getEffectiveMargin(cv, '0.6in', '0.46in', '0.38in');
  const itemsep = getItemsepValue(cv);
  const contact = buildContactItems(cv).join(' $\\cdot$ ');
  const sections = visibleSections(cv);

  const renderSec = (sec: CvSection): string => {
    const heading = `\\section{${escapeLatex(sec.title)}}`;
    if (isParagraphSection(sec)) {
      return `${heading}\n{\\small ${escapeLatex(sec.text!.trim())}}`;
    }
    if (hasStructuredPublications(cv, sec)) {
      return `${heading}\n${renderStructuredPublicationsLatex(cv, itemsep)}`;
    }
    if (sec.skillGroups && sec.skillGroups.length > 0) {
      const rows = sec.skillGroups
        .filter((g) => g.category.trim() || g.items.trim())
        .map((g) => `\\textbf{${escapeLatex(g.category)}}: {\\small ${escapeLatex(g.items)}}\\\\[2pt]`)
        .join('\n');
      return `${heading}\n${rows}`;
    }
    if (sec.entries.length === 0) return `${heading}\n% (Empty)`;
    return (
      `${heading}\n` +
      sec.entries
        .map((e) => {
          const d = e.showDate && e.date?.trim() ? escapeLatex(e.date.trim()) : '';
          const loc = e.showLocation && e.location?.trim() ? escapeLatex(e.location.trim()) : '';
          const desc = e.description?.trim() ? `{\\small\\textit{${escapeLatex(e.description.trim())}}}\\\\` : '';
          return `\\lcventry{${renderEntryTitle(e)}}{${d}}{${escapeLatex(e.subtitle)}}{${loc}}\n${desc}${renderStandardBulletList(e, 'lcvlist')}`;
        })
        .join('\n\n')
    );
  };

  const isTwoCol = variant === 'twocol' || variant === 'sidebar';
  const sideSecs = sections.filter((s) => s.column === 'side');
  const mainSecs = sections.filter((s) => s.column !== 'side');

  const headerBlock =
    variant === 'classic'
      ? `\\begin{center}
  {\\Huge\\bfseries\\color{lcvaccent} ${escapeLatex(cv.personal.fullName)}}\\\\[2pt]
  ${cv.personal.headline.trim() ? `{\\large\\textit{${escapeLatex(cv.personal.headline.trim())}}}\\\\[3pt]` : ''}
  {\\small ${contact}}
\\end{center}
\\vspace{6pt}`
      : `{\\Huge\\bfseries\\color{lcvaccent} ${escapeLatex(cv.personal.fullName)}}\\\\[2pt]
${cv.personal.headline.trim() ? `{\\large\\color{lcvmuted} ${escapeLatex(cv.personal.headline.trim())}}\\\\[3pt]` : ''}
{\\small\\color{lcvmuted} ${contact}}
\\vspace{4pt}
{\\color{lcvaccent}\\hrule height 1.2pt}
\\vspace{8pt}`;

  const bodyBlock = isTwoCol
    ? variant === 'twocol'
      ? `\\columnratio{0.35}
\\setlength{\\columnsep}{16pt}
\\begin{paracol}{2}

${sideSecs.map(renderSec).join('\n\n') || '% Left column'}

\\switchcolumn

${mainSecs.map(renderSec).join('\n\n') || '% Main column'}

\\end{paracol}`
      : `\\columnratio{0.66}
\\setlength{\\columnsep}{16pt}
\\begin{paracol}{2}

${mainSecs.map(renderSec).join('\n\n') || '% Main column'}

\\switchcolumn

${sideSecs.map(renderSec).join('\n\n') || '% Right sidebar'}

\\end{paracol}`
    : sections.map(renderSec).join('\n\n');

  const sectionFormat =
    variant === 'modern'
      ? `\\titleformat{\\section}{\\vspace{4pt}\\large\\bfseries\\color{lcvaccent}}{}{0em}{}[{\\color{lcvaccent}\\rule{\\linewidth}{1.2pt}}\\vspace{-2pt}]`
      : `\\titleformat{\\section}{\\vspace{4pt}\\large\\scshape\\bfseries\\color{lcvaccent}}{}{0em}{}[{\\color{lcvaccent}\\titlerule}\\vspace{-2pt}]`;

  return `${renderLicenseCommentHeader(cv)}\\documentclass[${paper},${size}]{article}

\\usepackage[T1]{fontenc}
\\usepackage[utf8]{inputenc}
\\usepackage[margin=${margin}]{geometry}
\\usepackage{xcolor}
\\usepackage{titlesec}
\\usepackage{enumitem}
\\usepackage[hidelinks]{hyperref}${isTwoCol ? '\n\\usepackage{paracol}' : ''}
${getFontPreamble(cv.style.font)}
${getSpacingPreamble(cv)}

\\definecolor{lcvaccent}{HTML}{${accent}}
\\definecolor{lcvmuted}{HTML}{475569}
\\pagestyle{empty}
\\setlength{\\parindent}{0pt}

${sectionFormat}

\\newcommand{\\lcventry}[4]{%
  \\textbf{#1}\\hfill{\\small\\color{lcvmuted}#2}\\\\%
  {\\small\\textit{#3}\\ifx\\relax#4\\relax\\else\\hfill\\color{lcvmuted}#4\\fi}%
  \\vspace{2pt}%
}
\\newenvironment{lcvlist}{%
  \\begin{itemize}[leftmargin=12pt, itemsep=${itemsep}, topsep=2pt, parsep=0pt]\\small
}{%
  \\end{itemize}\\vspace{3pt}
}

\\begin{document}

${headerBlock}

${bodyBlock}

\\end{document}
`;
}

/* -------------------------------------------------------------------------- */
/* 4. Deedy Resume (Apache 2.0 derived, two-column left sidebar)              */
/* -------------------------------------------------------------------------- */
export function generateDeedyResume(cv: CvDocument): string {
  const accent = hexToLatexRgb(cv.style.accentColor, '1D4ED8');
  const paper = getPaperOption(cv);
  const margin = getEffectiveMargin(cv, '0.55in', '0.42in', '0.35in');
  const contact = buildContactItems(cv).join(' \\textbar\\ ');
  const sections = visibleSections(cv);
  const sideSecs = sections.filter((s) => s.column === 'side');
  const mainSecs = sections.filter((s) => s.column !== 'side');

  return `${renderLicenseCommentHeader(cv)}\\documentclass{folio-deedy}
\\geometry{${paper}, margin=${margin}}
${getFontPreamble(cv.style.font)}
${getSpacingPreamble(cv)}
\\definecolor{deedyaccent}{HTML}{${accent}}

\\begin{document}
\\deedyname{${escapeLatex(cv.personal.fullName)}}{${cv.personal.headline.trim() ? `${escapeLatex(cv.personal.headline.trim())} \\textbar\\ ` : ''}${contact}}

\\columnratio{0.34}
\\setlength{\\columnsep}{18pt}
\\begin{paracol}{2}

${renderMacroSections(cv, sideSecs, 'deedysection', 'deedyentry', 'deedylist', 'stack') || '% Drag sections to the left sidebar column'}

\\switchcolumn

${renderMacroSections(cv, mainSecs, 'deedysection', 'deedyentry', 'deedylist', 'stack') || '% Drag sections to the main column'}

\\end{paracol}
\\end{document}
`;
}

/* -------------------------------------------------------------------------- */
/* 5. AltaCV (LPPL v1.3c+ derived, two-column right sidebar, incl. academic)  */
/* -------------------------------------------------------------------------- */
export function generateAltaCv(cv: CvDocument): string {
  const accent = hexToLatexRgb(cv.style.accentColor, '7C2D12');
  const paper = getPaperOption(cv);
  const margin = getEffectiveMargin(cv, '0.58in', '0.45in', '0.36in');
  const contact = buildContactItems(cv).join(' $\\cdot$ ');
  const sections = visibleSections(cv);
  const mainSecs = sections.filter((s) => s.column !== 'side');
  const sideSecs = sections.filter((s) => s.column === 'side');

  return `${renderLicenseCommentHeader(cv)}\\documentclass{folio-altacv}
\\geometry{${paper}, margin=${margin}}
${getFontPreamble(cv.style.font)}
${getSpacingPreamble(cv)}
\\definecolor{altaaccent}{HTML}{${accent}}

\\begin{document}
\\altaheader{${escapeLatex(cv.personal.fullName)}}{${escapeLatex(cv.personal.headline)}}{${contact}}

\\columnratio{0.64}
\\setlength{\\columnsep}{18pt}
\\begin{paracol}{2}

${renderMacroSections(cv, mainSecs, 'altasection', 'altaentry', 'altalist', 'dash') || '% Main column'}

\\switchcolumn

${renderMacroSections(cv, sideSecs, 'altasection', 'altaentry', 'altalist', 'dash') || '% Right sidebar'}

\\end{paracol}
\\end{document}
`;
}

/* -------------------------------------------------------------------------- */
/* 6. moderncv — 5 styles + academic section order                            */
/* -------------------------------------------------------------------------- */
export function generateModerncv(cv: CvDocument): string {
  const tpl = TEMPLATE_MAP[cv.templateId];
  const styleVariant = tpl.styleVariant || 'classic';
  const effectiveStyle = styleVariant === 'academic' ? 'classic' : styleVariant;
  const accent = hexToLatexRgb(cv.style.accentColor, '1E40AF');
  const paper = getPaperOption(cv);
  const margin = getEffectiveMargin(cv, '0.65in', '0.5in', '0.4in');
  const itemsep = getItemsepValue(cv);
  const contactInline = buildContactItems(cv).join(' $\\cdot$ ');
  const contactStacked = buildContactItems(cv).join(' \\\\ ');

  const headerMacro = (() => {
    switch (effectiveStyle) {
      case 'casual':
        return `\\mcheadercasual{${escapeLatex(cv.personal.fullName)}}{${escapeLatex(cv.personal.headline)}}{${contactInline}}`;
      case 'oldstyle':
        return `\\mcheaderoldstyle{${escapeLatex(cv.personal.fullName)}}{${escapeLatex(cv.personal.headline)}}{${contactInline}}`;
      case 'banking':
        return `\\mcheaderbanking{${escapeLatex(cv.personal.fullName)}}{${escapeLatex(cv.personal.headline)}}{${contactInline}}`;
      case 'fancy':
        return `\\mcheaderfancy{${escapeLatex(cv.personal.fullName)}}{${escapeLatex(cv.personal.headline)}}{${contactInline}}`;
      case 'classic':
      default:
        return `\\mcheaderclassic{${escapeLatex(cv.personal.fullName)}}{${escapeLatex(cv.personal.headline)}}{${contactStacked}}`;
    }
  })();

  const sectionCmd =
    effectiveStyle === 'banking'
      ? '\\mcsectionbanking'
      : effectiveStyle === 'fancy'
        ? '\\mcsectionfancy'
        : '\\mcsection';

  const entryCmd = effectiveStyle === 'banking' ? '\\mccventryfull' : '\\mccventry';

  const sectionBlocks = visibleSections(cv)
    .map((sec) => {
      const heading = `${sectionCmd}{${escapeLatex(sec.title)}}`;
      if (isParagraphSection(sec)) {
        return effectiveStyle === 'banking'
          ? `${heading}\n{\\small ${escapeLatex(sec.text!.trim())}}`
          : `${heading}\n${entryCmd}{}{}{}{}{\\small ${escapeLatex(sec.text!.trim())}}`;
      }
      if (hasStructuredPublications(cv, sec)) {
        return `${heading}\n${renderStructuredPublicationsLatex(cv, itemsep)}`;
      }
      if (sec.skillGroups && sec.skillGroups.length > 0) {
        const rows = sec.skillGroups
          .filter((g) => g.category.trim() || g.items.trim())
          .map((g) =>
            effectiveStyle === 'banking'
              ? `\\textbf{${escapeLatex(g.category)}}: {\\small ${escapeLatex(g.items)}}\\\\[2pt]`
              : `${entryCmd}{${escapeLatex(g.category)}}{}{}{}{\\small ${escapeLatex(g.items)}}`,
          )
          .join('\n');
        return `${heading}\n${rows}`;
      }
      if (sec.entries.length === 0) return `${heading}\n% (Empty)`;
      const entries = sec.entries
        .map((e) => {
          const d = e.showDate && e.date?.trim() ? escapeLatex(e.date.trim()) : '';
          const loc = e.showLocation && e.location?.trim() ? escapeLatex(e.location.trim()) : '';
          const desc = e.description?.trim() ? `\\\\{\\small\\textit{${escapeLatex(e.description.trim())}}}` : '';
          const bullets = e.bullets
            .filter((b) => b.text.trim())
            .map((b) => `  \\item ${escapeLatex(b.text.trim())}`)
            .join('\n');
          const list = bullets
            ? `\n\\begin{itemize}[leftmargin=12pt, itemsep=${itemsep}, topsep=2pt]\\small\n${bullets}\n\\end{itemize}`
            : '';
          return `${entryCmd}{${d}}{${renderEntryTitle(e)}}{${escapeLatex(e.subtitle)}}{${loc}}{${desc}${list}}`;
        })
        .join('\n');
      return `${heading}\n${entries}`;
    })
    .join('\n\n');

  return `${renderLicenseCommentHeader(cv)}\\documentclass{folio-moderncv}
% moderncv style variant: ${styleVariant}
\\geometry{${paper}, margin=${margin}}
${getFontPreamble(cv.style.font)}
${getSpacingPreamble(cv)}
\\definecolor{mcaccent}{HTML}{${accent}}

\\begin{document}
${headerMacro}

${sectionBlocks}

\\end{document}
`;
}

/* -------------------------------------------------------------------------- */
/* 7. Awesome-CV (LPPL v1.3c+ class, original sample content only)            */
/* -------------------------------------------------------------------------- */
export function generateAwesomeCv(cv: CvDocument): string {
  const accent = hexToLatexRgb(cv.style.accentColor, 'DC2626');
  const paper = getPaperOption(cv);
  const margin = getEffectiveMargin(cv, '0.62in', '0.48in', '0.38in');
  const contact = buildContactItems(cv).join(' \\textbar\\ ');

  return `${renderLicenseCommentHeader(cv)}\\documentclass{folio-awesome}
\\geometry{${paper}, margin=${margin}}
${getFontPreamble(cv.style.font)}
${getSpacingPreamble(cv)}
\\definecolor{awaccent}{HTML}{${accent}}

\\begin{document}
\\awesomeheader{${escapeLatex(cv.personal.fullName)}}{${escapeLatex(cv.personal.headline)}}{${contact}}

${renderMacroSections(cv, visibleSections(cv), 'awesomesection', 'awesomeentry', 'awesomelist', 'colon')}

\\end{document}
`;
}

/* -------------------------------------------------------------------------- */
/* 8. YAAC Another Awesome CV (CC BY-SA 4.0, LuaLaTeX)                        */
/* -------------------------------------------------------------------------- */
export function generateYaacCv(cv: CvDocument): string {
  const accent = hexToLatexRgb(cv.style.accentColor, '0E7490');
  const paper = getPaperOption(cv);
  const margin = getEffectiveMargin(cv, '0.6in', '0.46in', '0.38in');
  const contact = buildContactItems(cv).join(' $\\cdot$ ');

  return `${renderLicenseCommentHeader(cv)}\\documentclass{folio-yaac}
\\geometry{${paper}, margin=${margin}}
${getFontPreamble(cv.style.font)}
${getSpacingPreamble(cv)}
\\definecolor{yaacaccent}{HTML}{${accent}}

\\begin{document}
\\yaacheader{${escapeLatex(cv.personal.fullName)}}{${escapeLatex(cv.personal.headline)}}{${contact}}

${renderMacroSections(cv, visibleSections(cv), 'yaacsection', 'yaacentry', 'yaaclist', 'colon')}

\\end{document}
`;
}

/* -------------------------------------------------------------------------- */
/* 9. Twenty Seconds CV (MIT License, tinted two-column left sidebar)         */
/* -------------------------------------------------------------------------- */
export function generateTwentySecondsCv(cv: CvDocument): string {
  const accent = hexToLatexRgb(cv.style.accentColor, '0284C7');
  const paper = getPaperOption(cv);
  const margin = getEffectiveMargin(cv, '0.52in', '0.42in', '0.34in');
  const contactLines = buildContactItems(cv).join(' \\\\ ');
  const sections = visibleSections(cv);
  const sideSecs = sections.filter((s) => s.column === 'side');
  const mainSecs = sections.filter((s) => s.column !== 'side');

  return `${renderLicenseCommentHeader(cv)}\\documentclass{folio-twentyseconds}
\\geometry{${paper}, margin=${margin}}
${getFontPreamble(cv.style.font)}
${getSpacingPreamble(cv)}
\\definecolor{tsaccent}{HTML}{${accent}}

\\begin{document}
\\columnratio{0.34}
\\setlength{\\columnsep}{16pt}
\\begin{paracol}{2}

\\colorbox{tsbg}{%
  \\parbox{\\dimexpr\\linewidth-2\\fboxsep\\relax}{%
    \\vspace{6pt}%
    {\\LARGE\\bfseries\\color{tsaccent} ${escapeLatex(cv.personal.fullName)}}\\\\[3pt]%
    {\\small\\bfseries\\color{tsmuted} ${escapeLatex(cv.personal.headline)}}\\\\[6pt]%
    {\\footnotesize\\color{tsmuted} ${contactLines}}%
    \\vspace{8pt}%
  }%
}
\\vspace{8pt}

${renderMacroSections(cv, sideSecs, 'tssection', 'tsentry', 'tslist', 'stack') || '% Sidebar sections'}

\\switchcolumn

${renderMacroSections(cv, mainSecs, 'tssection', 'tsentry', 'tslist', 'colon') || '% Main sections'}

\\end{paracol}
\\end{document}
`;
}

/* -------------------------------------------------------------------------- */
/* 10. LimeCV (LPPL v1.3c+ derived, colored banner + asymmetric 2-column)     */
/* -------------------------------------------------------------------------- */
export function generateLimeCv(cv: CvDocument): string {
  const accent = hexToLatexRgb(cv.style.accentColor, '047857');
  const paper = getPaperOption(cv);
  const margin = getEffectiveMargin(cv, '0.56in', '0.45in', '0.36in');
  const contact = buildContactItems(cv).join(' $\\cdot$ ');
  const sections = visibleSections(cv);
  const sideSecs = sections.filter((s) => s.column === 'side');
  const mainSecs = sections.filter((s) => s.column !== 'side');

  return `${renderLicenseCommentHeader(cv)}\\documentclass{folio-limecv}
\\geometry{${paper}, margin=${margin}}
${getFontPreamble(cv.style.font)}
${getSpacingPreamble(cv)}
\\definecolor{limeaccent}{HTML}{${accent}}

\\begin{document}
\\limeheader{${escapeLatex(cv.personal.fullName)}}{${escapeLatex(cv.personal.headline)}}{${contact}}

\\columnratio{0.34}
\\setlength{\\columnsep}{18pt}
\\begin{paracol}{2}

${renderMacroSections(cv, sideSecs, 'limesection', 'limeentry', 'limelist', 'stack') || '% Left sidebar'}

\\switchcolumn

${renderMacroSections(cv, mainSecs, 'limesection', 'limeentry', 'limelist', 'colon') || '% Main column'}

\\end{paracol}
\\end{document}
`;
}

/* -------------------------------------------------------------------------- */
/* 11. AutoCV (MIT License, CI-friendly compact single-column developer CV)   */
/* -------------------------------------------------------------------------- */
export function generateAutoCv(cv: CvDocument): string {
  const accent = hexToLatexRgb(cv.style.accentColor, '1E3A5F');
  const paper = getPaperOption(cv);
  const size = `${cv.style.fontSizePt}pt`;
  const margin = getEffectiveMargin(cv, '0.58in', '0.45in', '0.36in');
  const itemsep = getItemsepValue(cv);
  const contact = buildContactItems(cv).join(' $|$ ');

  const sectionBlocks = visibleSections(cv)
    .map((sec) => {
      const heading = `\\section{${escapeLatex(sec.title)}}`;
      if (isParagraphSection(sec)) {
        return `${heading}\n{\\small ${escapeLatex(sec.text!.trim())}}`;
      }
      if (hasStructuredPublications(cv, sec)) {
        return `${heading}\n${renderStructuredPublicationsLatex(cv, itemsep)}`;
      }
      if (sec.skillGroups && sec.skillGroups.length > 0) {
        const rows = sec.skillGroups
          .filter((g) => g.category.trim() || g.items.trim())
          .map((g) => `\\textbf{${escapeLatex(g.category)}} & {\\small ${escapeLatex(g.items)}} \\\\`)
          .join('\n');
        return `${heading}\n\\begin{tabularx}{\\linewidth}{@{}l X@{}}\n${rows}\n\\end{tabularx}`;
      }
      if (sec.entries.length === 0) return `${heading}\n% (Empty)`;
      return (
        `${heading}\n` +
        sec.entries
          .map((e) => {
            const d = e.showDate && e.date?.trim() ? escapeLatex(e.date.trim()) : '';
            const loc = e.showLocation && e.location?.trim() ? escapeLatex(e.location.trim()) : '';
            const desc = e.description?.trim() ? `{\\small\\textit{${escapeLatex(e.description.trim())}}}\\\\` : '';
            const bullets = e.bullets
              .filter((b) => b.text.trim())
              .map((b) => `  \\item ${escapeLatex(b.text.trim())}`)
              .join('\n');
            const list = bullets
              ? `\n\\begin{itemize}[leftmargin=12pt, itemsep=${itemsep}, topsep=2pt]\\small\n${bullets}\n\\end{itemize}`
              : '\n\\vspace{3pt}';
            return `\\begin{tabularx}{\\linewidth}{@{}X r@{}}\n  \\textbf{${renderEntryTitle(e)}} & {\\small\\color{autoaccent}${d}} \\\\\n  {\\small\\textit{${escapeLatex(e.subtitle)}}} & {\\small\\color{automuted}${loc}} \\\\\n\\end{tabularx}\n${desc}${list}`;
          })
          .join('\n\n')
      );
    })
    .join('\n\n');

  return `${renderLicenseCommentHeader(cv)}\\documentclass[${paper},${size}]{article}

\\usepackage[T1]{fontenc}
\\usepackage[utf8]{inputenc}
\\usepackage[margin=${margin}]{geometry}
\\usepackage{xcolor}
\\usepackage{titlesec}
\\usepackage{tabularx}
\\usepackage{enumitem}
\\usepackage[hidelinks]{hyperref}
${getFontPreamble(cv.style.font)}
${getSpacingPreamble(cv)}

\\definecolor{autoaccent}{HTML}{${accent}}
\\definecolor{automuted}{HTML}{475569}
\\pagestyle{empty}
\\setlength{\\parindent}{0pt}

\\titleformat{\\section}{\\vspace{5pt}\\large\\bfseries\\color{autoaccent}}{}{0em}{}[{\\color{autoaccent}\\titlerule}\\vspace{2pt}]

\\begin{document}

\\begin{center}
  {\\Huge\\bfseries\\color{autoaccent} ${escapeLatex(cv.personal.fullName)}}\\\\[2pt]
  ${cv.personal.headline.trim() ? `{\\small\\bfseries ${escapeLatex(cv.personal.headline.trim())}}\\\\[2pt]` : ''}
  {\\footnotesize\\color{automuted} ${contact}}
\\end{center}
\\vspace{4pt}

${sectionBlocks}

\\end{document}
`;
}

/* -------------------------------------------------------------------------- */
/* 12. Awesome-PhD-CV (CC BY-SA 4.0, Academic CV & 1-Page Resume variants)    */
/* -------------------------------------------------------------------------- */
export function generateAwesomePhdCv(cv: CvDocument): string {
  const tpl = TEMPLATE_MAP[cv.templateId];
  const isResumeVariant = tpl.styleVariant === 'resume';
  const accent = hexToLatexRgb(cv.style.accentColor, isResumeVariant ? '0F766E' : '991B1B');
  const paper = getPaperOption(cv);
  const margin = isResumeVariant
    ? getEffectiveMargin(cv, '0.5in', '0.42in', '0.35in')
    : getEffectiveMargin(cv, '0.62in', '0.5in', '0.4in');
  const contact = buildContactItems(cv).join(' \\textbar\\ ');

  return `${renderLicenseCommentHeader(cv)}\\documentclass{folio-awesome-phd}
% Variant: ${isResumeVariant ? 'One-page scientist resume' : 'Multi-page academic CV'}
\\geometry{${paper}, margin=${margin}}
${getFontPreamble(cv.style.font)}
${getSpacingPreamble(cv)}
\\definecolor{phdaccent}{HTML}{${accent}}

\\begin{document}
\\phdheader{${escapeLatex(cv.personal.fullName)}}{${escapeLatex(cv.personal.headline)}}{${contact}}

${renderMacroSections(cv, visibleSections(cv), 'phdsection', 'phdentry', 'phdlist', 'colon')}

\\end{document}
`;
}

/* -------------------------------------------------------------------------- */
/* 13. academic-cv-template (Sangmin Lee, CC BY-SA 4.0)                       */
/* -------------------------------------------------------------------------- */
export function generateAcademicSangminCv(cv: CvDocument): string {
  const accent = hexToLatexRgb(cv.style.accentColor, '1E3A8A');
  const paper = getPaperOption(cv);
  const margin = getEffectiveMargin(cv, '0.6in', '0.48in', '0.38in');
  const contact = buildContactItems(cv).join(' $\\cdot$ ');

  return `${renderLicenseCommentHeader(cv)}\\documentclass{folio-academic-sangmin}
\\geometry{${paper}, margin=${margin}}
${getFontPreamble(cv.style.font)}
${getSpacingPreamble(cv)}
\\definecolor{smaccent}{HTML}{${accent}}

\\begin{document}
\\smheader{${escapeLatex(cv.personal.fullName)}}{${escapeLatex(cv.personal.headline)}}{${contact}}

${renderMacroSections(cv, visibleSections(cv), 'smsection', 'smentry', 'smlist', 'colon')}

\\end{document}
`;
}

/* -------------------------------------------------------------------------- */
/* 14. Academic CV (Hanyi Xu, MIT License, classic serif scholarly CV)        */
/* -------------------------------------------------------------------------- */
export function generateAcademicHanyixuCv(cv: CvDocument): string {
  const accent = hexToLatexRgb(cv.style.accentColor, '111827');
  const paper = getPaperOption(cv);
  const size = `${cv.style.fontSizePt}pt`;
  const margin = getEffectiveMargin(cv, '0.72in', '0.58in', '0.44in');
  const itemsep = getItemsepValue(cv);
  const contact = buildContactItems(cv).join(' $\\cdot$ ');

  const sectionBlocks = visibleSections(cv)
    .map((sec) => {
      const heading = `\\section{${escapeLatex(sec.title)}}`;
      if (isParagraphSection(sec)) {
        return `${heading}\n{\\small ${escapeLatex(sec.text!.trim())}}`;
      }
      if (hasStructuredPublications(cv, sec)) {
        return `${heading}\n${renderStructuredPublicationsLatex(cv, itemsep)}`;
      }
      if (sec.skillGroups && sec.skillGroups.length > 0) {
        const rows = sec.skillGroups
          .filter((g) => g.category.trim() || g.items.trim())
          .map((g) => `\\textbf{${escapeLatex(g.category)}}: {\\small ${escapeLatex(g.items)}}\\\\[2pt]`)
          .join('\n');
        return `${heading}\n${rows}`;
      }
      if (sec.entries.length === 0) return `${heading}\n% (Empty)`;
      return (
        `${heading}\n` +
        sec.entries
          .map((e) => {
            const d = e.showDate && e.date?.trim() ? escapeLatex(e.date.trim()) : '';
            const loc = e.showLocation && e.location?.trim() ? escapeLatex(e.location.trim()) : '';
            const desc = e.description?.trim() ? `{\\small\\textit{${escapeLatex(e.description.trim())}}}\\\\` : '';
            const bullets = e.bullets
              .filter((b) => b.text.trim())
              .map((b) => `  \\item ${escapeLatex(b.text.trim())}`)
              .join('\n');
            const list = bullets
              ? `\n\\begin{itemize}[leftmargin=14pt, itemsep=${itemsep}, topsep=2pt]\\small\n${bullets}\n\\end{itemize}`
              : '\n\\vspace{2pt}';
            return `\\noindent\\textbf{${renderEntryTitle(e)}}\\hfill{\\small\\color{hxmuted}${d}}\\\\\n{\\small\\textit{${escapeLatex(e.subtitle)}}\\ifx\\relax${loc}\\relax\\else\\hfill\\color{hxmuted}${loc}\\fi}\\par\n${desc}${list}`;
          })
          .join('\n\\vspace{3pt}\n')
      );
    })
    .join('\n\n');

  return `${renderLicenseCommentHeader(cv)}\\documentclass[${paper},${size}]{article}

\\usepackage[T1]{fontenc}
\\usepackage[utf8]{inputenc}
\\usepackage[margin=${margin}]{geometry}
\\usepackage{xcolor}
\\usepackage{titlesec}
\\usepackage{enumitem}
\\usepackage[hidelinks]{hyperref}
${getFontPreamble(cv.style.font)}
${getSpacingPreamble(cv)}

\\definecolor{hxaccent}{HTML}{${accent}}
\\definecolor{hxmuted}{HTML}{475569}
\\pagestyle{plain}
\\setlength{\\parindent}{0pt}

\\titleformat{\\section}{\\vspace{6pt}\\large\\bfseries\\scshape\\color{hxaccent}}{}{0em}{}[{\\color{hxaccent}\\titlerule}\\vspace{2pt}]

\\begin{document}

\\begin{center}
  {\\LARGE\\bfseries\\color{hxaccent} ${escapeLatex(cv.personal.fullName)}}\\\\[2pt]
  ${cv.personal.headline.trim() ? `{\\normalsize\\textit{${escapeLatex(cv.personal.headline.trim())}}}\\\\[3pt]` : ''}
  {\\footnotesize\\color{hxmuted} ${contact}}
\\end{center}
\\vspace{4pt}

${sectionBlocks}

\\end{document}
`;
}

export function generateLatexForTemplate(cv: CvDocument): string {
  const tpl = TEMPLATE_MAP[cv.templateId];
  switch (tpl.family) {
    case 'sb2nov':
      return generateSb2novResume(cv);
    case 'latexcv':
      return generateLatexcvResume(cv);
    case 'deedy':
      return generateDeedyResume(cv);
    case 'altacv':
      return generateAltaCv(cv);
    case 'moderncv':
      return generateModerncv(cv);
    case 'awesome':
      return generateAwesomeCv(cv);
    case 'awesome-phd':
      return generateAwesomePhdCv(cv);
    case 'academic-sangmin':
      return generateAcademicSangminCv(cv);
    case 'academic-hanyixu':
      return generateAcademicHanyixuCv(cv);
    case 'yaac':
      return generateYaacCv(cv);
    case 'twentyseconds':
      return generateTwentySecondsCv(cv);
    case 'limecv':
      return generateLimeCv(cv);
    case 'autocv':
      return generateAutoCv(cv);
    case 'jakes':
    default:
      return generateJakesResume(cv);
  }
}

export function generateLatexBundle(cv: CvDocument): LatexBundle {
  const template = TEMPLATE_MAP[cv.templateId];
  const mainTex = generateLatexForTemplate(cv);
  const cls = getClsFileForTemplate(cv.templateId);
  const pubs = cv.publications ?? [];
  const hasBib = pubs.length > 0;

  const files: LatexBundleFile[] = [
    { filename: 'main.tex', content: mainTex, kind: 'tex' },
  ];

  if (cls) {
    files.push({ filename: cls.filename, content: cls.content, kind: 'cls' });
  }

  if (hasBib) {
    files.push({
      filename: 'references.bib',
      content: generateBibtexFile(pubs),
      kind: 'bib',
    });
  }

  const licenseLines = [
    `Template Attribution & License Notice`,
    `=====================================`,
    ``,
    `Template: ${template.name}`,
    `Source URL: ${template.sourceUrl}`,
    `Original Repository: ${template.originalRepo}`,
    `Original Author(s): ${template.author}`,
    `License: ${template.licenseName} (${template.license})`,
    `License URL: ${template.licenseUrl}`,
    `Recommended LaTeX Engine: ${template.engine}`,
    `ATS Risk: ${template.atsRisk === 'high' ? 'Higher risk (two-column)' : 'Low risk (single-column)'} — ${template.atsNote}`,
    ``,
    template.licenseNotice,
  ];
  if (template.separateContentTerms) {
    licenseLines.push(``, `Separate Content Terms:`, template.separateContentTerms);
  }
  licenseLines.push(``, `Note: The personal CV content inside main.tex belongs exclusively to the user.`);

  files.push({ filename: 'LICENSE-TEMPLATE.txt', content: licenseLines.join('\n'), kind: 'license' });

  const readmeContent = [
    `# ${cv.personal.fullName || 'CV'} — LaTeX Export (${template.name})`,
    ``,
    `Generated by FolioTeX.`,
    ``,
    `## Files included`,
    `- \`main.tex\` — your CV content and template markup`,
    ...(cls ? [`- \`${cls.filename}\` — companion standalone class file`] : []),
    ...(hasBib ? [`- \`references.bib\` — BibTeX publication database (${pubs.length} entries)`] : []),
    `- \`LICENSE-TEMPLATE.txt\` — upstream template license & attribution notice`,
    ``,
    `## Compile locally (${template.engine})`,
    `\`\`\`bash`,
    `tectonic -X compile main.tex --untrusted`,
    `# or with the template's recommended engine:`,
    `${template.engineHint} main.tex`,
    `\`\`\``,
    ``,
    `## ATS Note`,
    `${template.atsNote}`,
    ``,
    `## Compile on Overleaf`,
    `Upload this ZIP directly to Overleaf (New Project -> Upload Project). Select **${template.engine}** in Overleaf Menu -> Compiler if needed.`,
  ].join('\n');

  files.push({ filename: 'README.md', content: readmeContent, kind: 'readme' });

  return { mainTex, files, template };
}
