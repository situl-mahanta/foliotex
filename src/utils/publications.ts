import type { PublicationItem, PublicationType } from '../types/cv';
import { createId } from '../data/sectionCatalog';
import { escapeLatex } from './latexEscape';

export const PUBLICATION_TYPE_ORDER: PublicationType[] = [
  'journal',
  'conference',
  'workshop',
  'preprint',
  'book',
  'chapter',
  'patent',
  'thesis',
  'other',
];

export const PUBLICATION_TYPE_LABELS: Record<PublicationType, string> = {
  journal: 'Journal Articles',
  conference: 'Conference Papers',
  workshop: 'Workshop Papers',
  preprint: 'Preprints & Manuscripts',
  book: 'Books',
  chapter: 'Book Chapters',
  patent: 'Patents',
  thesis: 'Theses & Dissertations',
  other: 'Other Publications',
};

const BIBTEX_ENTRY_TYPE_MAP: Record<PublicationType, string> = {
  journal: 'article',
  conference: 'inproceedings',
  workshop: 'inproceedings',
  preprint: 'misc',
  book: 'book',
  chapter: 'incollection',
  patent: 'misc',
  thesis: 'phdthesis',
  other: 'misc',
};

function stripOuterBracesOrQuotes(raw: string): string {
  let s = raw.trim();
  while (
    (s.startsWith('{') && s.endsWith('}')) ||
    (s.startsWith('"') && s.endsWith('"'))
  ) {
    // Only strip outer braces if balanced from start to end
    if (s.startsWith('{')) {
      let depth = 0;
      let balanced = true;
      for (let i = 0; i < s.length - 1; i++) {
        if (s[i] === '{') depth++;
        else if (s[i] === '}') depth--;
        if (depth === 0) {
          balanced = false;
          break;
        }
      }
      if (!balanced) break;
    }
    s = s.slice(1, -1).trim();
  }
  return s;
}

function cleanBibtexText(raw: string): string {
  return stripOuterBracesOrQuotes(raw)
    .replace(/\\&/g, '&')
    .replace(/\\%/g, '%')
    .replace(/\\_/g, '_')
    .replace(/\\textendash/g, '–')
    .replace(/\\textemdash/g, '—')
    .replace(/--/g, '–')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeAuthorName(raw: string): string {
  const cleaned = cleanBibtexText(raw);
  if (!cleaned) return '';
  if (cleaned.includes(',')) {
    const [last, first] = cleaned.split(',', 2).map((p) => p.trim());
    if (first && last) return `${first} ${last}`;
  }
  return cleaned;
}

function inferTypeFromEntry(entryType: string, fields: Record<string, string>): PublicationType {
  const t = entryType.toLowerCase();
  const venue = `${fields.journal || ''} ${fields.booktitle || ''} ${fields.eprint || ''} ${fields.note || ''}`.toLowerCase();
  if (venue.includes('arxiv') || venue.includes('biorxiv') || venue.includes('medrxiv') || venue.includes('preprint')) {
    return 'preprint';
  }
  if (t === 'article') return 'journal';
  if (t === 'inproceedings' || t === 'conference' || t === 'proceedings') {
    return venue.includes('workshop') ? 'workshop' : 'conference';
  }
  if (t === 'book') return 'book';
  if (t === 'incollection' || t === 'inbook') return 'chapter';
  if (t === 'phdthesis' || t === 'mastersthesis') return 'thesis';
  if (t === 'patent' || venue.includes('patent')) return 'patent';
  if (fields.journal) return 'journal';
  if (fields.booktitle) return 'conference';
  return 'other';
}

function readBalancedValue(input: string, startIdx: number): { value: string; nextIdx: number } {
  let i = startIdx;
  while (i < input.length && /\s/.test(input[i])) i++;
  if (i >= input.length) return { value: '', nextIdx: i };

  if (input[i] === '{') {
    let depth = 0;
    const start = i;
    while (i < input.length) {
      if (input[i] === '\\') {
        i += 2;
        continue;
      }
      if (input[i] === '{') depth++;
      else if (input[i] === '}') {
        depth--;
        if (depth === 0) {
          return { value: input.slice(start, i + 1), nextIdx: i + 1 };
        }
      }
      i++;
    }
    return { value: input.slice(start), nextIdx: input.length };
  }

  if (input[i] === '"') {
    const start = i;
    i++;
    while (i < input.length) {
      if (input[i] === '\\') {
        i += 2;
        continue;
      }
      if (input[i] === '"') {
        return { value: input.slice(start, i + 1), nextIdx: i + 1 };
      }
      i++;
    }
    return { value: input.slice(start), nextIdx: input.length };
  }

  // Bare token (year, month, macro)
  const start = i;
  while (i < input.length && input[i] !== ',' && input[i] !== '}' && input[i] !== '\n') {
    i++;
  }
  return { value: input.slice(start, i).trim(), nextIdx: i };
}

export function parseBibtex(input: string): { items: PublicationItem[]; errors: string[] } {
  const items: PublicationItem[] = [];
  const errors: string[] = [];
  const src = input.trim();
  if (!src) return { items, errors };

  let pos = 0;
  while (pos < src.length) {
    const atIdx = src.indexOf('@', pos);
    if (atIdx === -1) break;

    const headerMatch = src.slice(atIdx + 1).match(/^([a-zA-Z]+)\s*[({]/);
    if (!headerMatch) {
      pos = atIdx + 1;
      continue;
    }

    const entryType = headerMatch[1].toLowerCase();
    const openBraceIdx = atIdx + 1 + headerMatch[0].length - 1;
    const closeChar = src[openBraceIdx] === '{' ? '}' : ')';

    // Find matching closing brace for the entire entry
    let depth = 0;
    let i = openBraceIdx;
    while (i < src.length) {
      if (src[i] === '\\') {
        i += 2;
        continue;
      }
      if (src[i] === src[openBraceIdx]) depth++;
      else if (src[i] === closeChar) {
        depth--;
        if (depth === 0) break;
      }
      i++;
    }

    if (depth !== 0) {
      errors.push(`Unclosed BibTeX entry starting with @${entryType}.`);
      break;
    }

    const rawEntry = src.slice(atIdx, i + 1);
    const body = src.slice(openBraceIdx + 1, i);
    pos = i + 1;

    if (entryType === 'comment' || entryType === 'preamble' || entryType === 'string') {
      continue;
    }

    const commaIdx = body.indexOf(',');
    if (commaIdx === -1) {
      errors.push(`Skipped @${entryType} entry missing cite key or fields.`);
      continue;
    }

    const citeKey = body.slice(0, commaIdx).trim();
    const fieldStr = body.slice(commaIdx + 1);
    const fields: Record<string, string> = {};

    let fp = 0;
    while (fp < fieldStr.length) {
      while (fp < fieldStr.length && /[\s,]/.test(fieldStr[fp])) fp++;
      if (fp >= fieldStr.length) break;

      const eqMatch = fieldStr.slice(fp).match(/^([a-zA-Z0-9_-]+)\s*=\s*/);
      if (!eqMatch) {
        fp++;
        continue;
      }
      const fieldName = eqMatch[1].toLowerCase();
      fp += eqMatch[0].length;
      const { value, nextIdx } = readBalancedValue(fieldStr, fp);
      fields[fieldName] = value;
      fp = nextIdx;
    }

    const title = cleanBibtexText(fields.title || '');
    if (!title) {
      errors.push(`Skipped @${entryType}{${citeKey}} because it has no title.`);
      continue;
    }

    const authorsRaw = fields.author ? stripOuterBracesOrQuotes(fields.author) : '';
    const authors = authorsRaw
      ? authorsRaw
          .split(/\s+and\s+/i)
          .map(normalizeAuthorName)
          .filter(Boolean)
      : [];

    const venue = cleanBibtexText(
      fields.journal ||
        fields.booktitle ||
        fields.publisher ||
        fields.school ||
        fields.institution ||
        (fields.eprint ? `arXiv:${cleanBibtexText(fields.eprint)}` : '') ||
        '',
    );
    const yearMatch = (fields.year || '').match(/(\d{4})/);
    const year = yearMatch ? Number(yearMatch[1]) : new Date().getFullYear();
    const doi = fields.doi ? cleanBibtexText(fields.doi).replace(/^https?:\/\/(dx\.)?doi\.org\//i, '') : undefined;
    const url = fields.url ? stripOuterBracesOrQuotes(fields.url).trim() : undefined;

    items.push({
      id: createId('pub'),
      key: citeKey || `ref${year}${items.length + 1}`,
      type: inferTypeFromEntry(entryType, fields),
      title,
      authors,
      venue,
      year,
      month: fields.month ? cleanBibtexText(fields.month) : undefined,
      volume: fields.volume ? cleanBibtexText(fields.volume) : undefined,
      number: fields.number ? cleanBibtexText(fields.number) : undefined,
      pages: fields.pages ? cleanBibtexText(fields.pages) : undefined,
      doi: doi || undefined,
      url: url || (doi ? `https://doi.org/${doi}` : undefined),
      note: fields.note ? cleanBibtexText(fields.note) : undefined,
      rawBibtex: rawEntry,
    });
  }

  if (items.length === 0 && errors.length === 0) {
    errors.push('No valid BibTeX entries found. Expected format: @article{key, title={...}, author={...}, year={2025}}');
  }

  return { items, errors };
}

export function generateBibtexForItem(item: PublicationItem): string {
  if (item.rawBibtex?.trim()) {
    return item.rawBibtex.trim();
  }
  const bibType = BIBTEX_ENTRY_TYPE_MAP[item.type] || 'misc';
  const safeKey = (item.key || 'entry').replace(/[^a-zA-Z0-9_:-]/g, '') || 'entry';
  const fields: [string, string | undefined][] = [
    ['title', item.title],
    ['author', item.authors.join(' and ')],
    [item.type === 'journal' ? 'journal' : item.type === 'conference' || item.type === 'workshop' || item.type === 'chapter' ? 'booktitle' : 'howpublished', item.venue],
    ['year', String(item.year)],
    ['month', item.month],
    ['volume', item.volume],
    ['number', item.number],
    ['pages', item.pages],
    ['doi', item.doi],
    ['url', item.url],
    ['note', item.note],
  ];

  const body = fields
    .filter(([, v]) => Boolean(v && v.trim()))
    .map(([k, v]) => `  ${k} = {${v!.replace(/[{}]/g, '')}}`)
    .join(',\n');

  return `@${bibType}{${safeKey},\n${body}\n}`;
}

export function generateBibtexFile(items: PublicationItem[]): string {
  const header = `% Generated by FolioTeX\n% References database (${items.length} ${items.length === 1 ? 'entry' : 'entries'})\n\n`;
  return header + items.map(generateBibtexForItem).join('\n\n') + '\n';
}

export function groupPublicationsByType(
  items: PublicationItem[],
): { type: PublicationType; label: string; items: PublicationItem[] }[] {
  const grouped = new Map<PublicationType, PublicationItem[]>();
  for (const item of items) {
    const list = grouped.get(item.type) ?? [];
    list.push(item);
    grouped.set(item.type, list);
  }

  return PUBLICATION_TYPE_ORDER.filter((t) => (grouped.get(t)?.length ?? 0) > 0).map((type) => ({
    type,
    label: PUBLICATION_TYPE_LABELS[type],
    items: (grouped.get(type) ?? []).sort((a, b) => b.year - a.year || a.title.localeCompare(b.title)),
  }));
}

/**
 * Matches full names ("Nadia Okafor"), initialed names ("N. Okafor"),
 * and inverted names ("Okafor, Nadia" / "Okafor, N.") case-insensitively.
 */
export function authorMatchesHighlight(author: string, highlightName: string): boolean {
  const target = highlightName
    .replace(/^(dr\.?|prof\.?|mr\.?|ms\.?|mrs\.?)\s+/i, '')
    .trim()
    .toLowerCase();
  if (!target) return false;

  const candidate = normalizeAuthorName(author).toLowerCase().replace(/\./g, '').trim();
  const normalizedTarget = target.replace(/\./g, '').trim();
  if (candidate === normalizedTarget) return true;

  const tParts = normalizedTarget.split(/\s+/).filter(Boolean);
  const cParts = candidate.split(/\s+/).filter(Boolean);
  if (tParts.length < 2 || cParts.length < 2) return false;

  const tLast = tParts[tParts.length - 1];
  const cLast = cParts[cParts.length - 1];
  if (tLast !== cLast) return false;

  // Match first initial
  return tParts[0][0] === cParts[0][0];
}

export function formatAuthorsLatex(authors: string[], highlightName: string): string {
  return authors
    .map((a) => {
      const escaped = escapeLatex(a);
      return authorMatchesHighlight(a, highlightName) ? `\\textbf{\\underline{${escaped}}}` : escaped;
    })
    .join(', ');
}

export function formatPublicationVenueText(item: PublicationItem): string {
  const parts: string[] = [];
  if (item.venue) parts.push(item.venue);
  if (item.volume) {
    parts.push(item.number ? `${item.volume}(${item.number})` : item.volume);
  }
  if (item.pages) parts.push(`pp. ${item.pages}`);
  return parts.join(', ');
}

export function isValidDoi(raw: string): boolean {
  const cleaned = raw.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, '');
  return /^10\.\d{4,9}\/[-._;()/:A-Z0-9]+$/i.test(cleaned);
}

export function normalizeDoi(raw: string): string {
  return raw.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').trim();
}

export function isValidOrcid(raw: string): boolean {
  const cleaned = raw.trim().replace(/^https?:\/\/(www\.)?orcid\.org\//i, '');
  return /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/i.test(cleaned);
}

export function normalizeOrcid(raw: string): string {
  return raw.trim().replace(/^https?:\/\/(www\.)?orcid\.org\//i, '').toUpperCase().trim();
}
