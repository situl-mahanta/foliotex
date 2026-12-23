import test from 'node:test';
import assert from 'node:assert/strict';
import { createSampleCv } from '../data/sampleData';
import type { CvStyleSettings } from '../types/cv';
import {
  computeFitToPageStyle,
  duplicateSection,
  estimatePageFill,
  getOnePageSuggestions,
  moveSectionToColumn,
  parseImportedCvJson,
  reorderEntries,
  reorderSections,
  reorderToAcademicOrder,
  switchTemplatePreservingContent,
} from './cvHelpers';

test('reorderSections moves section to new position without losing items', () => {
  const cv = createSampleCv();
  const firstId = cv.sections[0].id;
  const thirdId = cv.sections[2].id;
  const reordered = reorderSections(cv.sections, firstId, thirdId);
  assert.equal(reordered.length, cv.sections.length);
  assert.equal(reordered[2].id, firstId);
});

test('moveSectionToColumn changes column slot accurately', () => {
  const cv = createSampleCv();
  const expId = cv.sections.find((s) => s.type === 'experience')!.id;
  const moved = moveSectionToColumn(cv.sections, expId, 'side');
  assert.equal(moved.find((s) => s.id === expId)?.column, 'side');
});

test('duplicateSection creates unique IDs for section, entries, and bullets', () => {
  const cv = createSampleCv();
  const exp = cv.sections.find((s) => s.type === 'experience')!;
  const res = duplicateSection(cv.sections, exp.id);
  assert.ok(res);
  assert.equal(res.sections.length, cv.sections.length + 1);
  const copy = res.sections.find((s) => s.id === res.newId)!;
  assert.notEqual(copy.id, exp.id);
  assert.notEqual(copy.entries[0].id, exp.entries[0].id);
  assert.notEqual(copy.entries[0].bullets[0].id, exp.entries[0].bullets[0].id);
});

test('reorderEntries reorders entries inside a section', () => {
  const cv = createSampleCv();
  const exp = cv.sections.find((s) => s.type === 'experience')!;
  const reordered = reorderEntries(exp.entries, exp.entries[0].id, exp.entries[1].id);
  assert.equal(reordered[0].id, exp.entries[1].id);
  assert.equal(reordered[1].id, exp.entries[0].id);
});

test('switchTemplatePreservingContent retains all sections and personal info', () => {
  const cv = createSampleCv();
  const switched = switchTemplatePreservingContent(cv, 'altacv');
  assert.equal(switched.templateId, 'altacv');
  assert.equal(switched.personal.fullName, cv.personal.fullName);
  assert.deepEqual(switched.sections, cv.sections);
});

test('estimatePageFill flags overflow when many entries are added', () => {
  const cv = createSampleCv();
  const initial = estimatePageFill(cv);
  assert.ok(initial.ratio > 0);
  const exp = cv.sections.find((s) => s.type === 'experience')!;
  for (let i = 0; i < 6; i++) {
    exp.entries.push({
      ...exp.entries[0],
      id: `extra-${i}`,
      bullets: [
        { id: `eb1-${i}`, text: 'Designed fault-tolerant replication across regions reducing downtime by 45%.' },
        { id: `eb2-${i}`, text: 'Built observability pipelines with structured traces and automated alerting thresholds.' },
      ],
    });
  }
  const crowded = estimatePageFill(cv);
  assert.equal(crowded.overflowsOnePage, true);
  assert.ok(crowded.pages >= 2);
});

test('computeFitToPageStyle adjusts spacing & margins before font and NEVER drops below 10pt', () => {
  let style: CvStyleSettings = {
    font: 'serif',
    accentColor: '#111827',
    pageSize: 'letter',
    fontSizePt: 11,
    compact: false,
    spacingScale: 'normal',
    marginScale: 'normal',
  };

  // Step 1: tighten spacing
  let step = computeFitToPageStyle(style);
  assert.equal(step.nextStyle.spacingScale, 'tight');
  assert.equal(step.nextStyle.fontSizePt, 11);
  style = step.nextStyle;

  // Step 2: narrow margins
  step = computeFitToPageStyle(style);
  assert.equal(step.nextStyle.marginScale, 'narrow');
  assert.equal(step.nextStyle.fontSizePt, 11);
  style = step.nextStyle;

  // Step 3: ultra-tight spacing
  step = computeFitToPageStyle(style);
  assert.equal(step.nextStyle.spacingScale, 'ultra-tight');
  assert.equal(step.nextStyle.fontSizePt, 11);
  style = step.nextStyle;

  // Step 4: reduce font size to 10pt floor
  step = computeFitToPageStyle(style);
  assert.equal(step.nextStyle.fontSizePt, 10);
  style = step.nextStyle;

  // Step 5: repeat — MUST stay >= 10pt and report no further change
  step = computeFitToPageStyle(style);
  assert.equal(step.nextStyle.fontSizePt, 10);
  assert.equal(step.changed, false);
  assert.equal(step.atMinimumFloor, true);
});

test('getOnePageSuggestions proposes hiding lower-priority sections or trimming long entries', () => {
  const cv = createSampleCv();
  const suggestions = getOnePageSuggestions(cv);
  assert.ok(suggestions.length > 0, 'Should return actionable suggestions');
  assert.ok(suggestions.some((s) => s.kind === 'hide-section' || s.kind === 'shorten-entry'));
});

test('reorderToAcademicOrder preserves all sections', () => {
  const cv = createSampleCv();
  const ordered = reorderToAcademicOrder(cv.sections);
  assert.equal(ordered.length, cv.sections.length);
});

test('parseImportedCvJson validates valid CV JSON and rejects invalid payloads', () => {
  const cv = createSampleCv();
  const good = parseImportedCvJson(JSON.stringify(cv));
  assert.equal(good.ok, true);

  const badSyntax = parseImportedCvJson('{broken');
  assert.equal(badSyntax.ok, false);

  const badSchema = parseImportedCvJson(JSON.stringify({ foo: 'bar' }));
  assert.equal(badSchema.ok, false);
});
