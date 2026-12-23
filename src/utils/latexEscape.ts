/**
 * Escapes all 10 LaTeX special characters safely in a single pass so
 * replacement tokens never get re-escaped.
 * Handles: \ { } & % $ # _ ~ ^
 */
export function escapeLatex(input: string | undefined | null): string {
  if (!input) return '';
  return String(input).replace(/[\\{}&%$#_~^]/g, (ch) => {
    switch (ch) {
      case '\\':
        return '\\textbackslash{}';
      case '{':
        return '\\{';
      case '}':
        return '\\}';
      case '&':
        return '\\&';
      case '%':
        return '\\%';
      case '$':
        return '\\$';
      case '#':
        return '\\#';
      case '_':
        return '\\_';
      case '~':
        return '\\textasciitilde{}';
      case '^':
        return '\\textasciicircum{}';
      default:
        return ch;
    }
  });
}

/**
 * Normalizes a URL for safe use in HTML href and LaTeX \href{}{}.
 * Blocks javascript:, data:, vbscript:, and file: schemes.
 */
export function sanitizeUrl(raw: string | undefined | null): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  if (/^(https?:|mailto:)/i.test(trimmed)) {
    return trimmed;
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    // Disallow unknown/unsafe schemes like javascript:, data:, file:
    return '';
  }
  if (trimmed.includes('@') && !trimmed.includes('/')) {
    return `mailto:${trimmed}`;
  }
  return `https://${trimmed}`;
}

/**
 * Escapes a URL specifically for LaTeX \href{url}{label}.
 * Strips control chars and escapes % # \ { } to keep LaTeX compilation safe.
 */
export function escapeLatexUrl(raw: string | undefined | null): string {
  const safe = sanitizeUrl(raw);
  if (!safe) return '';
  return safe
    .replace(/[\r\n\t]/g, '')
    .replace(/\\/g, '/')
    .replace(/%/g, '\\%')
    .replace(/#/g, '\\#')
    .replace(/\{/g, '%7B')
    .replace(/\}/g, '%7D');
}

/**
 * Validates and normalizes a CSS hex color (#RRGGBB) to uppercase 6-char hex without '#'.
 */
export function hexToLatexRgb(hex: string, fallback = '1E3A5F'): string {
  const cleaned = (hex || '').replace('#', '').trim();
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return cleaned.toUpperCase();
  }
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return cleaned
      .split('')
      .map((c) => c + c)
      .join('')
      .toUpperCase();
  }
  return fallback;
}

/**
 * Produces a safe single-segment filename for downloads and temp files.
 */
export function sanitizeFilename(name: string, fallback = 'cv'): string {
  const cleaned = (name || '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return cleaned || fallback;
}

/**
 * Strips protocol prefix and trailing slash for compact display in CVs.
 */
export function formatDisplayUrl(raw: string | undefined | null): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  return trimmed.replace(/^https?:\/\//i, '').replace(/^mailto:/i, '').replace(/\/$/, '');
}
