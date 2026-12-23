import { useRef, useState } from 'react';
import { Download, FilePlus2, RotateCcw, Upload, X } from 'lucide-react';
import { useCvStore } from '../store/useCvStore';
import { parseImportedCvJson } from '../utils/cvHelpers';
import { downloadJsonFile } from '../utils/exportActions';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function JsonImportExportModal({ open, onClose }: Props) {
  const cv = useCvStore((s) => s.cv);
  const importCv = useCvStore((s) => s.importCv);
  const loadSampleData = useCvStore((s) => s.loadSampleData);
  const loadBlankCv = useCvStore((s) => s.loadBlankCv);
  const showToast = useCvStore((s) => s.showToast);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pasteText, setPasteText] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleImportText = (raw: string) => {
    setError(null);
    const parsed = parseImportedCvJson(raw);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    importCv(parsed.data);
    setPasteText('');
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_000_000) {
      setError('File is too large (maximum 1 MB JSON).');
      return;
    }
    const text = await file.text();
    handleImportText(text);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="json-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 id="json-modal-title" className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              CV Data (JSON) & Presets
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Your entire CV is stored as one JSON object that autosaves locally in your browser.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close JSON dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              downloadJsonFile(cv);
              showToast('Downloaded CV JSON');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload JSON file
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleFileChange}
          />

          <button
            type="button"
            onClick={() => {
              loadSampleData();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Load sample CV
          </button>

          <button
            type="button"
            onClick={() => {
              loadBlankCv();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            Blank CV
          </button>
        </div>

        <div className="mt-5">
          <label htmlFor="json-paste-input" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Or paste exported JSON
          </label>
          <textarea
            id="json-paste-input"
            value={pasteText}
            onChange={(e) => {
              setPasteText(e.target.value);
              if (error) setError(null);
            }}
            rows={7}
            placeholder='{"schemaVersion": 1, "personal": { ... }, "sections": [ ... ]}'
            className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono text-slate-800 dark:text-slate-200 p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {error && (
            <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium rounded-md text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!pasteText.trim()}
            onClick={() => handleImportText(pasteText)}
            className="px-3.5 py-2 text-xs font-semibold rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            Import pasted JSON
          </button>
        </div>
      </div>
    </div>
  );
}
