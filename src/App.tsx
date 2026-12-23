import { useEffect, useState } from 'react';
import { useCvStore } from './store/useCvStore';
import { DocumentTypeChooser } from './components/DocumentTypeChooser';
import { TemplateGallery } from './components/TemplateGallery';
import { EditorLayout } from './components/EditorLayout';
import { LicensesModal } from './components/LicensesModal';
import { JsonImportExportModal } from './components/JsonImportExportModal';
import { PublicationsModal } from './components/PublicationsModal';
import { SamplesModal } from './components/SamplesModal';

export default function App() {
  const documentTypeChosen = useCvStore((s) => s.documentTypeChosen);
  const view = useCvStore((s) => s.view);
  const toastMessage = useCvStore((s) => s.toastMessage);
  const setCompileStatus = useCvStore((s) => s.setCompileStatus);

  const [licensesOpen, setLicensesOpen] = useState(false);
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [publicationsOpen, setPublicationsOpen] = useState(false);
  const [samplesOpen, setSamplesOpen] = useState(false);

  // Check whether backend Tectonic compile binary is available on mount
  useEffect(() => {
    let active = true;
    fetch('/api/compile/status')
      .then((r) => r.json())
      .then((data: { available?: boolean; engine?: string; shellEscape?: boolean; message?: string }) => {
        if (!active) return;
        setCompileStatus({
          available: Boolean(data.available),
          checked: true,
          engine: data.engine || 'tectonic',
          shellEscape: Boolean(data.shellEscape),
          message: data.message || '',
        });
      })
      .catch(() => {
        if (!active) return;
        setCompileStatus({
          available: false,
          checked: true,
          engine: 'tectonic',
          shellEscape: false,
          message: 'Compile server unavailable. Live sheet preview and vector PDF download are active.',
        });
      });
    return () => {
      active = false;
    };
  }, [setCompileStatus]);

  return (
    <>
      {!documentTypeChosen ? (
        <DocumentTypeChooser />
      ) : view === 'gallery' ? (
        <TemplateGallery
          onOpenLicenses={() => setLicensesOpen(true)}
          onOpenJsonModal={() => setJsonModalOpen(true)}
          onOpenSamples={() => setSamplesOpen(true)}
        />
      ) : (
        <EditorLayout
          onOpenLicenses={() => setLicensesOpen(true)}
          onOpenJsonModal={() => setJsonModalOpen(true)}
          onOpenPublications={() => setPublicationsOpen(true)}
          onOpenSamples={() => setSamplesOpen(true)}
        />
      )}

      <LicensesModal open={licensesOpen} onClose={() => setLicensesOpen(false)} />
      <JsonImportExportModal open={jsonModalOpen} onClose={() => setJsonModalOpen(false)} />
      <PublicationsModal open={publicationsOpen} onClose={() => setPublicationsOpen(false)} />
      <SamplesModal open={samplesOpen} onClose={() => setSamplesOpen(false)} />

      {/* Subtle transient feedback toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-xs font-medium shadow-lg pointer-events-none"
        >
          {toastMessage}
        </div>
      )}
    </>
  );
}
