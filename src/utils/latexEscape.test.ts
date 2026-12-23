import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeLatex, escapeLatexUrl, hexToLatexRgb, sanitizeFilename, sanitizeUrl } from './latexEscape';

test('escapeLatex escapes all 10 LaTeX special characters without double-escaping', () => {
  const raw = 'R&D cost $100k (+25%) #1_v2 {a} ~b ^c \\path';
  const out = escapeLatex(raw);
  assert.equal(
    out,
    'R\\&D cost \\$100k (+25\\%) \\#1\\_v2 \\{a\\} \\textasciitilde{}b \\textasciicircum{}c \\textbackslash{}path',
  );
});

test('escapeLatex handles empty and nullish inputs safely', () => {
  assert.equal(escapeLatex(''), '');
  assert.equal(escapeLatex(undefined), '');
  assert.equal(escapeLatex(null), '');
});

test('sanitizeUrl allows https/http/mailto and blocks javascript/data schemes', () => {
  assert.equal(sanitizeUrl('https://example.com'), 'https://example.com');
  assert.equal(sanitizeUrl('http://example.com/a'), 'http://example.com/a');
  assert.equal(sanitizeUrl('example.com'), 'https://example.com');
  assert.equal(sanitizeUrl('ada@example.com'), 'mailto:ada@example.com');
  assert.equal(sanitizeUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeUrl('data:text/html,<script>alert(1)</script>'), '');
});

test('escapeLatexUrl escapes TeX url special chars and strips control chars', () => {
  assert.equal(escapeLatexUrl('https://example.com/a#b%20c'), 'https://example.com/a\\#b\\%20c');
  assert.equal(escapeLatexUrl('javascript:alert(1)'), '');
});

test('hexToLatexRgb normalizes 3-char and 6-char hex codes', () => {
  assert.equal(hexToLatexRgb('#1e3a5f'), '1E3A5F');
  assert.equal(hexToLatexRgb('#abc'), 'AABBCC');
  assert.equal(hexToLatexRgb('not-a-color', '111827'), '111827');
});

test('sanitizeFilename strips path separators and unsafe characters', () => {
  assert.equal(sanitizeFilename('../../Maya Chen CV!'), 'maya-chen-cv');
  assert.equal(sanitizeFilename('!!!', 'resume'), 'resume');
});
