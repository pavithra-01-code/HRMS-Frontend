import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { toast } from 'sonner';

import { DocumentPreviewModal } from '../../components/shared/DocumentPreviewModal';
import type { GobDocumentRequirement } from '../../types/stageConfiguration.types';
import type { GobPortalDocumentSubmission } from '../../types/runtime.types';

interface DynamicDocumentRendererProps {
  requirements: GobDocumentRequirement[];
  uploaded: GobPortalDocumentSubmission[];
  formData?: Record<string, unknown>;
  uploadInstructions?: string | null;
  disabled?: boolean;
  onUpload: (params: {
    documentCode: string;
    side: string;
    file: File;
    documentNumber?: string;
    issueDate?: string;
    expiryDate?: string;
  }) => Promise<void>;
  onDownload: (doc: GobPortalDocumentSubmission) => Promise<void>;
  onPreviewBlob?: (doc: GobPortalDocumentSubmission) => Promise<Blob>;
  onDelete?: (doc: GobPortalDocumentSubmission) => Promise<void>;
}

export function DynamicDocumentRenderer({
  requirements,
  uploaded,
  formData,
  uploadInstructions,
  disabled = false,
  onUpload,
  onDownload,
  onPreviewBlob,
  onDelete,
}: DynamicDocumentRendererProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<GobPortalDocumentSubmission | null>(null);
  const [meta, setMeta] = useState<
    Record<string, { documentNumber?: string; issueDate?: string; expiryDate?: string }>
  >({});

  if (requirements.length === 0) return null;

  async function processFile(
    req: GobDocumentRequirement,
    side: string,
    file: File | undefined,
  ) {
    if (!file) return;

    const maxBytes = (req.maxSizeMb || 10) * 1024 * 1024;
    if (file.size > maxBytes) {
      toast.error(`'${file.name}' exceeds the maximum limit of ${req.maxSizeMb} MB.`);
      return;
    }

    const allowed = (req.allowedFormats ?? ['PDF', 'JPG', 'JPEG', 'PNG']).map((f) =>
      f.toLowerCase().replace(/^\./, ''),
    );
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (allowed.length > 0 && ext && !allowed.includes(ext)) {
      toast.error(
        `Unsupported format '.${ext}'. Allowed formats: ${allowed.join(', ').toUpperCase()}.`,
      );
      return;
    }

    const key = `${req.code}-${side}`;
    setBusyKey(key);
    try {
      const m = meta[req.code] ?? {};
      await onUpload({
        documentCode: req.code,
        side,
        file,
        documentNumber: m.documentNumber,
        issueDate: m.issueDate,
        expiryDate: m.expiryDate,
      });
      toast.success(`Uploaded '${req.name}' (${side}).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Document upload failed.');
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-3.5">
      {uploadInstructions && (
        <div className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3 text-xs text-[var(--gob-text-secondary)]">
          {uploadInstructions}
        </div>
      )}

      {requirements.map((req) => {
        const docs = uploaded.filter(
          (u) => u.documentCode.toLowerCase() === req.code.toLowerCase(),
        );
        const sides = req.frontBackUpload ? ['Front', 'Back'] : ['Single'];
        const m = meta[req.code] ?? {};
        const conditionalTriggerVal =
          req.conditionalFieldCode && formData
            ? String(formData[req.conditionalFieldCode] ?? '').trim()
            : '';
        const conditionallyMandatory = !req.mandatory && conditionalTriggerVal.length > 0;
        const effectiveMandatory = req.mandatory || conditionallyMandatory;

        return (
          <div
            key={req.id}
            className={`rounded-xl border p-4 transition-colors ${
              conditionallyMandatory && docs.length === 0
                ? 'border-amber-500/50 bg-[var(--gob-gold-soft)]'
                : 'border-[var(--gob-border)] bg-[var(--gob-bg-panel)]'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <FileText className="size-4 text-[var(--gob-gold)]" />
                  <h4 className="text-sm font-semibold text-[var(--gob-text-primary)]">
                    {req.name}
                  </h4>
                  <span
                    className={
                      effectiveMandatory
                        ? conditionallyMandatory
                          ? 'rounded-full border border-amber-500/50 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300'
                          : 'rounded-full border border-[var(--gob-border-gold)] bg-[var(--gob-gold-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--gob-gold-light)]'
                        : 'rounded-full border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-2 py-0.5 text-[10px] text-[var(--gob-text-muted)]'
                    }
                  >
                    {conditionallyMandatory
                      ? 'Mandatory (Number Entered)'
                      : req.mandatory
                        ? 'Mandatory'
                        : 'Optional'}
                  </span>
                </div>
                {req.instructions && (
                  <p className="mt-1 text-xs text-[var(--gob-text-secondary)]">
                    {req.instructions}
                  </p>
                )}
                <p className="mt-0.5 text-[11px] text-[var(--gob-text-muted)]">
                  Accepted: {(req.allowedFormats ?? ['PDF', 'JPG', 'PNG']).join(', ')} · Max{' '}
                  {req.maxSizeMb} MB {req.frontBackUpload ? '· Front & Back required' : ''}
                </p>
              </div>

              {docs.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                  <CheckCircle2 className="size-3" /> {docs.length} Uploaded
                </span>
              )}
            </div>

            {/* Metadata Inputs */}
            {(req.collectDocumentNumber || req.collectIssueDate || req.collectExpiryDate) && (
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {req.collectDocumentNumber && (
                  <input
                    type="text"
                    disabled={disabled}
                    value={m.documentNumber ?? ''}
                    onChange={(e) =>
                      setMeta((prev) => ({
                        ...prev,
                        [req.code]: { ...m, documentNumber: e.target.value },
                      }))
                    }
                    placeholder="Document Number"
                    className="gob-input h-9 rounded-lg px-3 text-xs"
                  />
                )}
                {req.collectIssueDate && (
                  <input
                    type="date"
                    disabled={disabled}
                    value={m.issueDate ?? ''}
                    onChange={(e) =>
                      setMeta((prev) => ({
                        ...prev,
                        [req.code]: { ...m, issueDate: e.target.value },
                      }))
                    }
                    aria-label="Issue Date"
                    className="gob-input h-9 rounded-lg px-3 text-xs"
                  />
                )}
                {req.collectExpiryDate && (
                  <input
                    type="date"
                    disabled={disabled}
                    value={m.expiryDate ?? ''}
                    onChange={(e) =>
                      setMeta((prev) => ({
                        ...prev,
                        [req.code]: { ...m, expiryDate: e.target.value },
                      }))
                    }
                    aria-label="Expiry Date"
                    className="gob-input h-9 rounded-lg px-3 text-xs"
                  />
                )}
              </div>
            )}

            {/* Drag & Drop Zones per Side */}
            {!disabled && (
              <div
                className={`mt-3 grid gap-3 ${sides.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}
              >
                {sides.map((side) => {
                  const key = `${req.code}-${side}`;
                  const existing = docs.find(
                    (d) => d.side.toLowerCase() === side.toLowerCase(),
                  );
                  const isBusy = busyKey === key;
                  const isDragging = dragKey === key;

                  return (
                    <label
                      key={side}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragKey(key);
                      }}
                      onDragLeave={() => setDragKey(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragKey(null);
                        void processFile(req, side, e.dataTransfer.files?.[0]);
                      }}
                      className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-4 text-center transition ${
                        isDragging
                          ? 'border-[var(--gob-gold)] bg-[var(--gob-gold-soft)]'
                          : 'border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] hover:border-[var(--gob-border-gold)]'
                      }`}
                    >
                      <UploadCloud className="size-5 text-[var(--gob-gold)]" />
                      <p className="mt-1.5 text-xs font-medium text-[var(--gob-text-primary)]">
                        {isBusy
                          ? 'Uploading...'
                          : existing
                            ? `Drop file to replace ${side === 'Single' ? req.name : side}`
                            : `Drag & drop or browse ${side === 'Single' ? '' : `(${side})`}`}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[var(--gob-text-muted)]">
                        Click to choose file from device
                      </p>
                      <input
                        type="file"
                        disabled={disabled || isBusy}
                        className="hidden"
                        onChange={(e) => {
                          void processFile(req, side, e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  );
                })}
              </div>
            )}

            {/* Uploaded Files List */}
            {docs.length > 0 && (
              <div className="mt-3 space-y-2">
                {docs.map((d) => (
                  <div
                    key={d.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[var(--gob-text-primary)]">
                        {d.fileName}{' '}
                        <span className="text-[10px] text-[var(--gob-text-muted)]">
                          ({d.side} · {(d.fileSizeBytes / 1024).toFixed(0)} KB)
                        </span>
                      </p>
                      {d.correctionRemarks && (
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-amber-300">
                          <AlertTriangle className="size-3" /> {d.correctionRemarks}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[var(--gob-bg-panel)] px-2 py-0.5 text-[10px] text-[var(--gob-text-secondary)]">
                        {d.reviewStatus}
                      </span>
                      {onPreviewBlob && (
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(d)}
                          title="Inline preview"
                          className="rounded-lg border border-[var(--gob-border)] p-1.5 text-[var(--gob-text-secondary)] transition hover:border-[var(--gob-border-gold)] hover:text-[var(--gob-gold-light)]"
                        >
                          <Eye className="size-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void onDownload(d)}
                        title="Download document"
                        className="rounded-lg border border-[var(--gob-border)] p-1.5 text-[var(--gob-text-secondary)] transition hover:border-[var(--gob-border-gold)] hover:text-[var(--gob-gold-light)]"
                      >
                        <Download className="size-3.5" />
                      </button>
                      {!disabled && onDelete && (
                        <button
                          type="button"
                          onClick={() => void onDelete(d)}
                          title="Remove document"
                          className="rounded-lg border border-[var(--gob-border)] p-1.5 text-red-400 transition hover:border-red-500/40 hover:bg-red-500/10"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {previewDoc && onPreviewBlob && (
        <DocumentPreviewModal
          open={Boolean(previewDoc)}
          fileName={previewDoc.fileName}
          contentType={previewDoc.contentType}
          fetchBlob={() => onPreviewBlob(previewDoc)}
          onClose={() => setPreviewDoc(null)}
        />
      )}
    </div>
  );
}
