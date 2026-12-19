import { useEffect, useState } from 'react';
import { Download, FileText, Loader2, X, ZoomIn, ZoomOut } from 'lucide-react';

interface DocumentPreviewModalProps {
  open: boolean;
  fileName: string;
  contentType?: string | null;
  fetchBlob: () => Promise<Blob>;
  onClose: () => void;
}

export function DocumentPreviewModal({
  open,
  fileName,
  contentType,
  fetchBlob,
  onClose,
}: DocumentPreviewModalProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [resolvedType, setResolvedType] = useState<string>(contentType ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (!open) return;
    let active = true;
    let createdUrl: string | null = null;
    setLoading(true);
    setError(null);
    setZoom(1);

    fetchBlob()
      .then((blob) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
        setResolvedType(blob.type || contentType || '');
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load document preview.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [open, fetchBlob, contentType]);

  if (!open) return null;

  const isPdf =
    resolvedType.toLowerCase().includes('pdf') || fileName.toLowerCase().endsWith('.pdf');
  const isImage =
    resolvedType.toLowerCase().startsWith('image/') ||
    /\.(png|jpe?g|webp|gif)$/i.test(fileName);

  const handleDownload = () => {
    if (!objectUrl) return;
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = fileName;
    a.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${fileName}`}
    >
      <div className="flex h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--gob-border-gold)] bg-[var(--gob-bg-secondary)] shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--gob-border)] bg-[var(--gob-bg-primary)] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <FileText className="size-4 shrink-0 text-[var(--gob-gold)]" />
            <span className="truncate text-xs font-semibold text-[var(--gob-text-primary)]">
              {fileName}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {isImage && objectUrl && (
              <>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                  className="rounded-lg border border-[var(--gob-border)] p-1.5 text-[var(--gob-text-secondary)] hover:border-[var(--gob-border-gold)]"
                  title="Zoom Out"
                >
                  <ZoomOut className="size-3.5" />
                </button>
                <span className="min-w-10 text-center text-[11px] text-[var(--gob-text-muted)]">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                  className="rounded-lg border border-[var(--gob-border)] p-1.5 text-[var(--gob-text-secondary)] hover:border-[var(--gob-border-gold)]"
                  title="Zoom In"
                >
                  <ZoomIn className="size-3.5" />
                </button>
              </>
            )}
            {objectUrl && (
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--gob-border-gold)] bg-[var(--gob-gold-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--gob-gold-light)]"
              >
                <Download className="size-3.5" /> Download
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[var(--gob-text-muted)] hover:bg-white/5 hover:text-[var(--gob-text-primary)]"
              aria-label="Close preview"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center overflow-auto bg-[var(--gob-bg-primary)] p-4">
          {loading ? (
            <div className="flex flex-col items-center gap-2 text-xs text-[var(--gob-text-muted)]">
              <Loader2 className="size-6 animate-spin text-[var(--gob-gold)]" />
              <span>Loading document preview…</span>
            </div>
          ) : error ? (
            <div className="text-center text-xs text-red-400">{error}</div>
          ) : isPdf && objectUrl ? (
            <iframe
              src={objectUrl}
              title={fileName}
              className="h-full w-full rounded-lg border border-[var(--gob-border)] bg-white"
            />
          ) : isImage && objectUrl ? (
            <img
              src={objectUrl}
              alt={fileName}
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
              className="max-h-full max-w-full rounded-lg border border-[var(--gob-border)] object-contain transition-transform"
            />
          ) : (
            <div className="space-y-3 text-center">
              <p className="text-xs text-[var(--gob-text-secondary)]">
                Inline preview is not supported for this file format ({resolvedType || 'file'}).
              </p>
              {objectUrl && (
                <button
                  type="button"
                  onClick={handleDownload}
                  className="gob-btn-gold inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold"
                >
                  <Download className="size-3.5" /> Download File
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
