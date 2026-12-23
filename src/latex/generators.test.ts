import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSampleCv } from '../data/sampleData';
import { REJECTED_TEMPLATES, TEMPLATES } from '../data/templates';
import { generateLatexBundle, generateLatexForTemplate } from './generators';
import { switchTemplatePreservingContent } from '../utils/cvHelpers';
import { generateVectorPdfBytes } from '../utils/pdfExport';

function stripLatexComments(source: string): string {
  return source
    .split('\n')
    .map((line) => {
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '%' && (i === 0 || line[i - 1] !== '\\')) {
          return line.slice(0, i);
        }
      }
      return line;
    })
    .join('\n');
}

function assertBalancedBraces(source: string, label: string) {
  const code = stripLatexComments(source);
  let depth = 0;
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    if (ch === '\\') {
      i++; // Skip escaped char like \{ or \}
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      assert.ok(depth >= 0, `${label}: unmatched closing brace '}' at index ${i}`);
    }
  }
  assert.equal(depth, 0, `${label}: unbalanced braces (final depth ${depth})`);
}

function assertMatchedEnvironments(source: string, label: string) {
  const code = stripLatexComments(source);
  const stack: string[] = [];
  const regex = /\\(begin|end)\{([a-zA-Z*]+)\}/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(code)) !== null) {
    const [, kind, env] = match;
    if (kind === 'begin') {
      stack.push(env);
    } else {
      const top = stack.pop();
      assert.equal(top, env, `${label}: mismatched \\end{${env}} (expected \\end{${top ?? 'none'}})`);
    }
  }
  assert.deepEqual(stack, [], `${label}: unclosed LaTeX environment(s): ${stack.join(', ')}`);
}

test('templates.json catalog has 24 complete templates, engine metadata, ATS labels, and rejected list', () => {
  const raw = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'templates.json'), 'utf8'));
  assert.equal(TEMPLATES.length, 24);
  assert.equal(raw.templates.length, 24);
  assert.ok(REJECTED_TEMPLATES.length >= 7, 'Should document rejected templates including unverified repos');
  assert.ok(
    REJECTED_TEMPLATES.some((r) => r.sourceUrl.includes('mahadevxo/cv-template')),
    'Should honestly record mahadevxo/cv-template under rejected because LICENSE could not be verified',
  );

  for (const r of REJECTED_TEMPLATES) {
    assert.ok(r.name && r.license && r.reason && r.sourceUrl, `Rejected entry missing metadata: ${r.name}`);
  }

  const requiredEngines = new Set(['pdfLaTeX', 'XeLaTeX', 'LuaLaTeX']);
  for (const tpl of TEMPLATES) {
    assert.ok(tpl.sourceUrl.startsWith('https://'), `${tpl.id} sourceUrl must be https`);
    assert.ok(tpl.author.length > 0, `${tpl.id} author required`);
    assert.ok(tpl.license.length > 0, `${tpl.id} license required`);
    assert.ok(requiredEngines.has(tpl.engine), `${tpl.id} engine invalid: ${tpl.engine}`);
    if (tpl.layout === 'two-column') {
      assert.equal(tpl.atsRisk, 'high', `${tpl.id} two-column template must be flagged high ATS risk`);
      assert.match(tpl.atsNote.toLowerCase(), /ats/, `${tpl.id} atsNote should explain ATS risk`);
    }
  }
});

test('all 24 templates generate balanced, escaped LaTeX with license notices and zero author PII', () => {
  const base = createSampleCv();
  base.personal.fullName = 'Alex & Sam';
  const exp = base.sections.find((s) => s.type === 'experience')!;
  exp.entries[0].bullets[0].text = 'Cut costs by 50% ($200K) #1_rank {fast} ~ ^ \\';

  // Ensure document body (excluding comment header) never leaks upstream author emails/names
  const forbiddenAuthorStrings = [
    'debarghya',
    'jakegut@',
    'posquit0',
    'darwiin',
    'spagnuolo',
    'pieters',
  ];

  for (const tpl of TEMPLATES) {
    const cv = switchTemplatePreservingContent(base, tpl.id);
    const tex = generateLatexForTemplate(cv);
    const docBody = stripLatexComments(tex);

    assert.ok(tex.includes('\\documentclass'), `${tpl.id} should include \\documentclass`);
    assert.ok(tex.includes('\\begin{document}'), `${tpl.id} should include \\begin{document}`);
    assert.ok(tex.includes('\\end{document}'), `${tpl.id} should include \\end{document}`);
    assert.ok(tex.includes('Alex \\& Sam'), `${tpl.id} should escape ampersand in name`);
    assert.ok(tex.includes('50\\%'), `${tpl.id} should escape percent`);
    assert.ok(tex.includes('\\$200K'), `${tpl.id} should escape dollar sign`);
    assert.ok(tex.includes('\\#1\\_rank'), `${tpl.id} should escape hash and underscore`);
    assert.ok(tex.includes('\\textbackslash{}'), `${tpl.id} should escape backslash`);
    assert.ok(tex.includes(tpl.licenseName), `${tpl.id} should include license notice`);
    assert.ok(tex.includes(`% Recommended Engine: ${tpl.engine}`), `${tpl.id} should declare recommended engine`);

    assertBalancedBraces(tex, `${tpl.id} main.tex`);
    assertMatchedEnvironments(tex, `${tpl.id} main.tex`);

    for (const s of forbiddenAuthorStrings) {
      assert.ok(!docBody.toLowerCase().includes(s), `${tpl.id} body must not contain upstream author token "${s}"`);
    }
  }
});

test('hidden sections are excluded from LaTeX output', () => {
  const cv = createSampleCv();
  const exp = cv.sections.find((s) => s.type === 'experience')!;
  exp.visible = false;
  const tex = generateLatexForTemplate(cv);
  assert.ok(!tex.includes('multi-region write-ahead log replication'));
  assert.ok(!tex.includes('\\section{Experience}'));
});

test('all template bundles include valid .cls files when declared, LICENSE-TEMPLATE.txt, and README.md', () => {
  const base = createSampleCv();

  for (const tpl of TEMPLATES) {
    const bundle = generateLatexBundle(switchTemplatePreservingContent(base, tpl.id));
    assert.equal(bundle.files.some((f) => f.filename === 'main.tex'), true);
    assert.equal(bundle.files.some((f) => f.filename === 'LICENSE-TEMPLATE.txt'), true);
    assert.equal(bundle.files.some((f) => f.filename === 'README.md'), true);

    const clsFile = bundle.files.find((f) => f.kind === 'cls');
    if (tpl.clsFilename) {
      assert.ok(clsFile, `${tpl.id} must include ${tpl.clsFilename}`);
      assert.equal(clsFile.filename, tpl.clsFilename);
      assert.ok(clsFile.content.includes('\\ProvidesClass'), `${tpl.id} .cls must declare ProvidesClass`);
      assert.ok(bundle.mainTex.includes(`\\documentclass{${tpl.clsFilename.replace('.cls', '')}}`), `${tpl.id} main.tex must load ${tpl.clsFilename}`);
      assertBalancedBraces(clsFile.content, `${tpl.id} ${clsFile.filename}`);
    } else {
      assert.equal(clsFile, undefined, `${tpl.id} should not emit an undeclared .cls file`);
    }
  }
});

test('moderncv emits distinct style macros for all 5 variants', () => {
  const base = createSampleCv();
  const expectations: Record<string, string> = {
    'moderncv-casual': '\\mcheadercasual',
    'moderncv-classic': '\\mcheaderclassic',
    'moderncv-oldstyle': '\\mcheaderoldstyle',
    'moderncv-banking': '\\mcheaderbanking',
    'moderncv-fancy': '\\mcheaderfancy',
  };

  for (const [id, macro] of Object.entries(expectations)) {
    const tex = generateLatexForTemplate(switchTemplatePreservingContent(base, id as typeof base.templateId));
    assert.ok(tex.includes(macro), `${id} should use ${macro}`);
  }
});

test('vector PDF fallback exports non-empty PDF bytes for every template', async () => {
  const base = createSampleCv();
  for (const tpl of TEMPLATES) {
    const bytes = await generateVectorPdfBytes(switchTemplatePreservingContent(base, tpl.id));
    assert.ok(bytes.byteLength > 1200, `${tpl.id} PDF bytes too small: ${bytes.byteLength}`);
    const header = new TextDecoder().decode(bytes.slice(0, 5));
    assert.equal(header, '%PDF-', `${tpl.id} output must start with %PDF-`);
  }
});
