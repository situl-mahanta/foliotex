import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { PublicationItem, PublicationType } from '../types/cv';
import { useCvStore } from '../store/useCvStore';
import {
  authorMatchesHighlight,
  formatPublicationVenueText,
  generateBibtexFile,
  groupPublicationsByType,
  isValidDoi,
  isValidOrcid,
  normalizeDoi,
  normalizeOrcid,
  parseBibtex,
  PUBLICATION_TYPE_LABELS,
  PUBLICATION_TYPE_ORDER,
} from '../utils/publications';
import { copyToClipboard } from '../utils/exportActions';
import { createId } from '../data/sectionCatalog';

interface PublicationsModalProps {
  open: boolean;
  onClose: () => void;
}

type ModalTab = 'manage' | 'import' | 'bibtex';

const SAMPLE_BIBTEX = `@article{okafor2026example,
  title = {Multi-Scale Spatial Modeling of Tumor Microenvironments},
  author = {Okafor, Nadia and Chen, David and Brooks, Daniel},
  journal = {Journal of Computational Biology},
  year = {2026},
  volume = {33},
  pages = {104--121},
  doi = {10.5555/sample.2026.001}
}`;

export function PublicationsModal({ open, onClose }: PublicationsModalProps) {
  const cv = useCvStore((s) => s.cv);
  const addPublications = useCvStore((s) => s.addPublications);
  const deletePublication = useCvStore((s) => s.deletePublication);
  const setHighlightAuthorName = useCvStore((s) => s.setHighlightAuthorName);
  const setUseBibtex = useCvStore((s) => s.setUseBibtex);
  const showToast = useCvStore((s) => s.showToast);

  const [tab, setTab] = useState<ModalTab>((cv.publications?.length ?? 0) > 0 ? 'manage' : 'import');
  const [bibInput, setBibInput] = useState('');
  const [doiInput, setDoiInput] = useState('');
  const [orcidInput, setOrcidInput] = useState(cv.personal.orcid || '');
  const [busy, setBusy] = useState<'doi' | 'orcid' | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);
  const [copiedBib, setCopiedBib] = useState(false);

  // Manual entry form
  const [showManual, setShowManual] = useState(false);
  const [mTitle, setMTitle] = useState('');
  const [mAuthors, setMAuthors] = useState(cv.personal.fullName || '');
  const [mVenue, setMVenue] = useState('');
  const [mYear, setMYear] = useState(String(new Date().getFullYear()));
  const [mType, setMType] = useState<PublicationType>('journal');
  const [mDoi, setMDoi] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const publications = useMemo(() => cv.publications ?? [], [cv.publications]);
  const highlightName = cv.highlightAuthorName ?? cv.personal.fullName ?? '';
  const groups = useMemo(() => groupPublicationsByType(publications), [publications]);
  const generatedBib = useMemo(() => generateBibtexFile(publications), [publications]);

  if (!open) return null;

  const handleBibtexImport = () => {
    setFeedback(null);
    const { items, errors } = parseBibtex(bibInput);
    if (items.length === 0) {
      setFeedback({ kind: 'error', text: errors[0] || 'No BibTeX entries could be parsed.' });
      return;
    }
    const added = addPublications(items);
    if (added === 0) {
      setFeedback({ kind: 'ok', text: 'All parsed entries were already in your publication list.' });
    } else {
      setFeedback({
        kind: 'ok',
        text: `Imported ${added} ${added === 1 ? 'publication' : 'publications'}${errors.length > 0 ? ` (${errors.length} warning)` : ''}.`,
      });
      setBibInput('');
      setTab('manage');
      showToast(`Imported ${added} ${added === 1 ? 'publication' : 'publications'}`);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setBibInput(text);
    const { items, errors } = parseBibtex(text);
    if (items.length === 0) {
      setFeedback({ kind: 'error', text: errors[0] || 'Could not parse uploaded .bib file.' });
    } else {
      const added = addPublications(items);
      setFeedback({
        kind: 'ok',
        text: `Imported ${added} ${added === 1 ? 'entry' : 'entries'} from ${file.name}.`,
      });
      setTab('manage');
    }
    e.target.value = '';
  };

  const handleDoiLookup = async () => {
    setFeedback(null);
    const clean = normalizeDoi(doiInput);
    if (!isValidDoi(clean)) {
      setFeedback({ kind: 'error', text: 'Enter a valid DOI (e.g. 10.1038/s41586-020-2649-2).' });
      return;
    }
    setBusy('doi');
    try {
      const res = await fetch(`/api/publications/doi?doi=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok || !data.item) {
        setFeedback({ kind: 'error', text: data.message || 'DOI lookup failed.' });
        return;
      }
      const added = addPublications([data.item as PublicationItem]);
      setDoiInput('');
      setFeedback({
        kind: 'ok',
        text: added > 0 ? `Added "${data.item.title}" via Crossref.` : 'That DOI is already in your list.',
      });
      if (added > 0) setTab('manage');
    } catch {
      setFeedback({ kind: 'error', text: 'Network error contacting DOI lookup service.' });
    } finally {
      setBusy(null);
    }
  };

  const handleOrcidLookup = async () => {
    setFeedback(null);
    const clean = normalizeOrcid(orcidInput);
    if (!isValidOrcid(clean)) {
      setFeedback({ kind: 'error', text: 'Enter a valid 16-digit ORCID iD (e.g. 0000-0002-1825-0097).' });
      return;
    }
    setBusy('orcid');
    try {
      const res = await fetch(`/api/publications/orcid?orcid=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.items)) {
        setFeedback({ kind: 'error', text: data.message || 'ORCID lookup failed.' });
        return;
      }
      if (data.items.length === 0) {
        setFeedback({ kind: 'ok', text: 'No public works found on that ORCID profile.' });
        return;
      }
      const added = addPublications(data.items as PublicationItem[]);
      setFeedback({
        kind: 'ok',
        text: `Imported ${added} new ${added === 1 ? 'work' : 'works'} from ORCID (${data.items.length} fetched).`,
      });
      if (added > 0) setTab('manage');
    } catch {
      setFeedback({ kind: 'error', text: 'Network error contacting ORCID lookup service.' });
    } finally {
      setBusy(null);
    }
  };

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim()) return;
    const yearNum = Math.min(2100, Math.max(1900, parseInt(mYear, 10) || new Date().getFullYear()));
    const authors = mAuthors
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);
    const firstLast = (authors[0] || 'pub').split(/\s+/).pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'pub';
    const item: PublicationItem = {
      id: createId('pub'),
      key: `${firstLast}${yearNum}${Math.floor(Math.random() * 90 + 10)}`,
      type: mType,
      title: mTitle.trim(),
      authors,
      venue: mVenue.trim(),
      year: yearNum,
      doi: mDoi.trim() ? normalizeDoi(mDoi) : undefined,
    };
    addPublications([item]);
    setMTitle('');
    setMVenue('');
    setMDoi('');
    setShowManual(false);
    setFeedback({ kind: 'ok', text: 'Added publication manually.' });
  };

  const handleDownloadBib = () => {
    const blob = new Blob([generatedBib], { type: 'application/x-bibtex;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'references.bib';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    showToast('Downloaded references.bib');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Publications Manager"
    >
      <div className="bg-white dark:bg-[#171A21] border border-stone-200 dark:border-stone-700 rounded-lg shadow-2xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-stone-200 dark:border-stone-800">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-amber-800 dark:text-amber-400" />
            <div>
              <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                Publications Manager
              </h2>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                Import via BibTeX, DOI, or ORCID · Grouped by type · Sorted newest first
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500"
            aria-label="Close publications manager"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-nav + Author Highlight Control */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-2.5 bg-stone-50 dark:bg-[#12151B] border-b border-stone-200 dark:border-stone-800">
          <div className="flex items-center gap-1">
            {(
              [
                ['manage', `List (${publications.length})`],
                ['import', 'Import BibTeX / DOI / ORCID'],
                ['bibtex', 'references.bib'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                data-testid={`pub-tab-${id}`}
                onClick={() => setTab(id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  tab === id
                    ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-1.5 text-[11px] text-stone-600 dark:text-stone-400">
            <span>Highlight author:</span>
            <input
              type="text"
              value={highlightName}
              onChange={(e) => setHighlightAuthorName(e.target.value)}
              placeholder={cv.personal.fullName || 'Your name'}
              className="px-2 py-1 text-xs rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 w-36"
            />
          </label>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`mx-5 mt-3 px-3 py-2 rounded-md text-xs flex items-center gap-2 border ${
              feedback.kind === 'error'
                ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-800 dark:text-red-300'
                : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300'
            }`}
          >
            {feedback.kind === 'error' ? (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Check className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {tab === 'import' && (
            <>
              {/* BibTeX paste & upload */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                    Paste BibTeX or upload a .bib file
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setBibInput(SAMPLE_BIBTEX)}
                      className="text-[11px] text-amber-800 dark:text-amber-400 hover:underline"
                    >
                      Insert example
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800"
                    >
                      <Upload className="w-3 h-3" />
                      Upload .bib
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".bib,.txt"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </div>
                </div>
                <textarea
                  data-testid="bibtex-textarea"
                  value={bibInput}
                  onChange={(e) => setBibInput(e.target.value)}
                  rows={6}
                  placeholder="@article{key2026, title={...}, author={Last, First and ...}, journal={...}, year={2026}}"
                  className="w-full font-mono text-xs p-2.5 rounded-md border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-900 text-stone-900 dark:text-stone-100"
                />
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    data-testid="import-bibtex-btn"
                    onClick={handleBibtexImport}
                    disabled={!bibInput.trim()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-stone-200 disabled:opacity-40"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Parse &amp; Import BibTeX
                  </button>
                </div>
              </div>

              {/* DOI & ORCID */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-stone-200 dark:border-stone-800">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-stone-900 dark:text-stone-100 block">
                    Import by DOI (Crossref)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={doiInput}
                      onChange={(e) => setDoiInput(e.target.value)}
                      placeholder="10.1038/s41586-020-2649-2"
                      className="flex-1 px-2.5 py-1.5 text-xs rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    />
                    <button
                      type="button"
                      onClick={handleDoiLookup}
                      disabled={busy === 'doi' || !doiInput.trim()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40"
                    >
                      {busy === 'doi' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Fetch'}
                    </button>
                  </div>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    Queries Crossref securely via server proxy.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-stone-900 dark:text-stone-100 block">
                    Import from ORCID (Public Works)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={orcidInput}
                      onChange={(e) => setOrcidInput(e.target.value)}
                      placeholder="0000-0002-1825-0097"
                      className="flex-1 px-2.5 py-1.5 text-xs rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    />
                    <button
                      type="button"
                      onClick={handleOrcidLookup}
                      disabled={busy === 'orcid' || !orcidInput.trim()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40"
                    >
                      {busy === 'orcid' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Fetch'}
                    </button>
                  </div>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    Fetches public publications from pub.orcid.org.
                  </p>
                </div>
              </div>
            </>
          )}

          {tab === 'manage' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs text-stone-700 dark:text-stone-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(cv.useBibtex ?? publications.length > 0)}
                    onChange={(e) => setUseBibtex(e.target.checked)}
                    className="rounded border-stone-300 dark:border-stone-600"
                  />
                  <span>Include BibTeX citation keys &amp; references.bib metadata in LaTeX</span>
                </label>

                <button
                  type="button"
                  onClick={() => setShowManual((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add manually
                </button>
              </div>

              {showManual && (
                <form
                  onSubmit={handleManualAdd}
                  className="p-3.5 rounded-md border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-900/60 space-y-2.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      value={mTitle}
                      onChange={(e) => setMTitle(e.target.value)}
                      placeholder="Paper title"
                      className="sm:col-span-2 px-2.5 py-1.5 text-xs rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    />
                    <select
                      value={mType}
                      onChange={(e) => setMType(e.target.value as PublicationType)}
                      className="px-2 py-1.5 text-xs rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    >
                      {PUBLICATION_TYPE_ORDER.map((t) => (
                        <option key={t} value={t}>
                          {PUBLICATION_TYPE_LABELS[t]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={mAuthors}
                      onChange={(e) => setMAuthors(e.target.value)}
                      placeholder="Authors (comma-separated)"
                      className="sm:col-span-2 px-2.5 py-1.5 text-xs rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    />
                    <input
                      type="number"
                      value={mYear}
                      onChange={(e) => setMYear(e.target.value)}
                      placeholder="Year"
                      className="px-2.5 py-1.5 text-xs rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={mVenue}
                      onChange={(e) => setMVenue(e.target.value)}
                      placeholder="Journal, Conference, or Preprint server"
                      className="px-2.5 py-1.5 text-xs rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    />
                    <input
                      type="text"
                      value={mDoi}
                      onChange={(e) => setMDoi(e.target.value)}
                      placeholder="DOI (optional)"
                      className="px-2.5 py-1.5 text-xs rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowManual(false)}
                      className="px-2.5 py-1 text-xs rounded border border-stone-300 dark:border-stone-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 text-xs font-medium rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900"
                    >
                      Save Publication
                    </button>
                  </div>
                </form>
              )}

              {groups.length === 0 ? (
                <div className="text-center py-10 border border-dashed border-stone-300 dark:border-stone-700 rounded-md">
                  <p className="text-sm font-medium text-stone-700 dark:text-stone-300">
                    No structured publications yet
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                    Import from BibTeX, DOI, or ORCID to group by type, highlight your name, and export references.bib.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('import')}
                    className="mt-3 px-3 py-1.5 text-xs font-medium rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900"
                  >
                    Import Publications
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {groups.map((group) => (
                    <div key={group.type}>
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-400 pb-1 border-b border-stone-200 dark:border-stone-800 mb-2">
                        {group.label} ({group.items.length})
                      </h3>
                      <div className="space-y-2">
                        {group.items.map((pub) => (
                          <div
                            key={pub.id}
                            className="flex items-start justify-between gap-3 p-2.5 rounded-md border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-900/40"
                          >
                            <div className="text-xs leading-relaxed min-w-0">
                              <div className="text-stone-700 dark:text-stone-300">
                                {pub.authors.map((a, idx) => {
                                  const match = authorMatchesHighlight(a, highlightName);
                                  return (
                                    <span key={`${pub.id}-a-${idx}`}>
                                      {idx > 0 ? ', ' : ''}
                                      <span className={match ? 'font-bold underline text-stone-900 dark:text-stone-50' : ''}>
                                        {a}
                                      </span>
                                    </span>
                                  );
                                })}
                                {pub.authors.length > 0 ? '. ' : ''}
                                <span className="font-semibold text-stone-900 dark:text-stone-100">
                                  {pub.title}.
                                </span>{' '}
                                {formatPublicationVenueText(pub) && (
                                  <span className="italic">{formatPublicationVenueText(pub)}, </span>
                                )}
                                <span>{pub.year}.</span>
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                                <span className="font-mono">{pub.key}</span>
                                {pub.doi && (
                                  <a
                                    href={`https://doi.org/${pub.doi}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-0.5 text-amber-800 dark:text-amber-400 hover:underline"
                                  >
                                    doi:{pub.doi}
                                    <ExternalLink className="w-2.5 h-2.5" />
                                  </a>
                                )}
                                {pub.note && <span>· {pub.note}</span>}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => deletePublication(pub.id)}
                              className="p-1 rounded text-stone-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 shrink-0"
                              aria-label={`Remove ${pub.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'bibtex' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-medium text-stone-700 dark:text-stone-300">
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>references.bib ({publications.length} entries)</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={publications.length === 0}
                    onClick={async () => {
                      await copyToClipboard(generatedBib);
                      setCopiedBib(true);
                      setTimeout(() => setCopiedBib(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40"
                  >
                    {copiedBib ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedBib ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={publications.length === 0}
                    onClick={handleDownloadBib}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 disabled:opacity-40"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download .bib</span>
                  </button>
                </div>
              </div>
              <pre className="p-3 rounded-md bg-stone-950 text-stone-100 text-[11px] font-mono overflow-x-auto leading-relaxed max-h-96">
                {publications.length > 0
                  ? generatedBib
                  : '% Add or import publications to generate references.bib automatically.'}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
