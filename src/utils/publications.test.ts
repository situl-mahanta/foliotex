import test from 'node:test';
import assert from 'node:assert/strict';
import {
  authorMatchesHighlight,
  formatAuthorsLatex,
  generateBibtexFile,
  groupPublicationsByType,
  isValidDoi,
  isValidOrcid,
  normalizeDoi,
  normalizeOrcid,
  parseBibtex,
} from './publications';
import { SCIENTIST_SAMPLES } from '../data/scientistSamples';
import { generateLatexBundle } from '../latex/generators';
import { cvDocumentSchema } from './cvHelpers';
import { generateVectorPdfWithMeta } from './pdfExport';

test('parseBibtex parses multiple entry types, inverted author names, and nested braces', () => {
  const bib = `
@article{okafor2026tumor,
  title = {{Graph-Regularized} Spatial Modeling of Tumors},
  author = {Okafor, Nadia and Patel, Samira and Daniel Brooks},
  journal = {Nature Methods},
  year = {2026},
  volume = {23},
  pages = {412--424},
  doi = {https://doi.org/10.5555/demo.2026.011}
}

@inproceedings{okafor2025recomb,
  title = "Uncertainty-Aware Cell-Type Alignment",
  author = {N. Okafor and K. Takahashi},
  booktitle = {Proceedings of RECOMB},
  year = 2025
}

@misc{okafor2026arxiv,
  title = {Zero-Shot CRISPR Response Prediction},
  author = {Okafor, Nadia},
  eprint = {2602.10482},
  note = {arXiv preprint},
  year = {2026}
}`;

  const { items, errors } = parseBibtex(bib);
  assert.equal(errors.length, 0);
  assert.equal(items.length, 3);
  assert.equal(items[0].type, 'journal');
  assert.equal(items[0].doi, '10.5555/demo.2026.011');
  assert.deepEqual(items[0].authors, ['Nadia Okafor', 'Samira Patel', 'Daniel Brooks']);
  assert.equal(items[1].type, 'conference');
  assert.equal(items[2].type, 'preprint');
});

test('groupPublicationsByType groups and sorts newest-first; authorMatchesHighlight handles full/initial/inverted names', () => {
  const { items } = parseBibtex(`
@article{a2023, title={Old Paper}, author={Nadia Okafor and A. Smith}, journal={J1}, year={2023}}
@article{a2026, title={New Paper}, author={Okafor, N. and B. Jones}, journal={J2}, year={2026}}
@inproceedings{c2025, title={Conf Paper}, author={N. Okafor}, booktitle={NeurIPS}, year={2025}}
`);
  const groups = groupPublicationsByType(items);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].type, 'journal');
  assert.equal(groups[0].items[0].year, 2026);
  assert.equal(groups[0].items[1].year, 2023);
  assert.equal(groups[1].type, 'conference');

  assert.equal(authorMatchesHighlight('Nadia Okafor', 'Nadia Okafor'), true);
  assert.equal(authorMatchesHighlight('Okafor, N.', 'Nadia Okafor'), true);
  assert.equal(authorMatchesHighlight('N. Okafor', 'Dr. Nadia Okafor'), true);
  assert.equal(authorMatchesHighlight('A. Smith', 'Nadia Okafor'), false);

  const tex = formatAuthorsLatex(['Nadia Okafor', 'A. Smith'], 'Nadia Okafor');
  assert.ok(tex.includes('\\textbf{\\underline{Nadia Okafor}}'));
  assert.ok(!tex.includes('\\textbf{\\underline{A. Smith}}'));
});

test('DOI and ORCID validators accept valid IDs and reject malformed inputs', () => {
  assert.equal(isValidDoi('10.1038/s41586-020-2649-2'), true);
  assert.equal(isValidDoi('https://doi.org/10.1038/s41586-020-2649-2'), true);
  assert.equal(normalizeDoi('https://doi.org/10.1038/s41586-020-2649-2'), '10.1038/s41586-020-2649-2');
  assert.equal(isValidDoi('not-a-doi'), false);
  assert.equal(isValidDoi('https://evil.example/10.1000/abc'), false);

  assert.equal(isValidOrcid('0000-0002-1825-0097'), true);
  assert.equal(isValidOrcid('https://orcid.org/0000-0002-1825-009X'), true);
  assert.equal(normalizeOrcid('https://orcid.org/0000-0002-1825-009x'), '0000-0002-1825-009X');
  assert.equal(isValidOrcid('1234-5678'), false);
});

test('all 8 fictional scientist samples validate, emit references.bib, and render vector PDFs', async () => {
  assert.equal(SCIENTIST_SAMPLES.length, 8);
  const cvs = SCIENTIST_SAMPLES.filter((s) => s.documentType === 'academic-cv');
  const resumes = SCIENTIST_SAMPLES.filter((s) => s.documentType === 'resume');
  assert.equal(cvs.length, 4);
  assert.equal(resumes.length, 4);

  for (const sample of SCIENTIST_SAMPLES) {
    const doc = sample.create();
    const parsed = cvDocumentSchema.safeParse(doc);
    assert.equal(parsed.success, true, `${sample.id} failed schema validation`);

    const bundle = generateLatexBundle(doc);
    const bibFile = bundle.files.find((f) => f.kind === 'bib');
    assert.ok(bibFile, `${sample.id} must include references.bib`);
    assert.equal(bibFile.filename, 'references.bib');
    assert.ok(bibFile.content.includes('@'), `${sample.id} references.bib must contain BibTeX entries`);
    assert.ok(generateBibtexFile(doc.publications ?? []).length > 30);

    const { bytes, pageCount } = await generateVectorPdfWithMeta(doc);
    assert.ok(bytes.byteLength > 1500, `${sample.id} PDF too small`);
    assert.ok(pageCount >= 1, `${sample.id} must have >= 1 page`);
  }
});
