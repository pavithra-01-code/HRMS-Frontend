import { useState } from 'react';
import { AlertTriangle, CheckCircle2, FileText, Upload } from 'lucide-react';
import { toast } from 'sonner';

import type { GobDocumentRequirement } from '../../types/stageConfiguration.types';
import type { GobPortalDocumentSubmission } from '../../types/runtime.types';

interface CandidateDocumentRendererProps {
  requirements: GobDocumentRequirement[];
  uploaded: GobPortalDocumentSubmission[];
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
}

export function CandidateDocumentRenderer({
  requirements,
  uploaded,
  uploadInstructions,
  disabled = false,
  onUpload,
}: CandidateDocumentRendererProps) {
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [meta, setMeta] = useState<
    Record<string, { documentNumber?: string; issueDate?: string; expiryDate?: string }>
  >({});

  if (requirements.length === 0) return null;

  async function handleFileSelect(req: GobDocumentRequirement, side: string, file: File | undefined) {
    if (!file) return;
    setBusyCode(`${req.code}-${side}`);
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
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusyCode(null);
    }
  }

  return (
    <div className="space-y-3">
      {uploadInstructions && (
        <div className="rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-3 py-2 text-xs text-[var(--gob-text-secondary)]">
          {uploadInstructions}
        </div>
      )}

      {requirements.map((req) => {
        const docs = uploaded.filter(
          (u) => u.documentCode.toLowerCase() === req.code.toLowerCase(),
        );
        const sides = req.frontBackUpload ? ['Front', 'Back'] : ['Single'];
        const m = meta[req.code] ?? {};

        return (
          <div
            key={req.id}
            className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <FileText className="size-4 text-[var(--gob-gold)]" />
                  <h4 className="text-sm font-semibold text-[var(--gob-text-primary)]">
                    {req.name}
                  </h4>
                  <span
                    className={
                      req.mandatory
                        ? 'rounded bg-[var(--gob-gold-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--gob-gold-light)]'
                        : 'rounded bg-[var(--gob-bg-secondary)] px-1.5 py-0.5 text-[10px] text-[var(--gob-text-muted)]'
                    }
                  >
                    {req.mandatory ? 'Mandatory' : 'Optional'}
                  </span>
                </div>
                {req.instructions && (
                  <p className="mt-1 text-[11px] text-[var(--gob-text-secondary)]">
                    {req.instructions}
                  </p>
                )}
                <p className="mt-0.5 text-[10px] text-[var(--gob-text-muted)]">
                  Allowed: {(req.allowedFormats ?? ['PDF', 'JPG', 'PNG']).join(', ')} · Max{' '}
                  {req.maxSizeMb} MB
                </p>
              </div>

              {docs.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                  <CheckCircle2 className="size-3" /> {docs.length} Uploaded
                </span>
              )}
            </div>

            {/* Optional Document Metadata Fields */}
            {(req.collectDocumentNumber || req.collectIssueDate || req.collectExpiryDate) && (
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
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
                    className="gob-input h-8 rounded-lg px-2.5 text-xs"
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
                    className="gob-input h-8 rounded-lg px-2.5 text-xs"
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
                    className="gob-input h-8 rounded-lg px-2.5 text-xs"
                  />
                )}
              </div>
            )}

            {/* Upload Buttons per Side */}
            <div className="mt-3 flex flex-wrap gap-2">
              {sides.map((side) => {
                const existing = docs.find((d) => d.side.toLowerCase() === side.toLowerCase());
                const isBusy = busyCode === `${req.code}-${side}`;
                return (
                  <label
                    key={side}
                    className="gob-btn-outline-gold inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-medium"
                  >
                    <Upload className="size-3.5" />
                    {isBusy
                      ? 'Uploading...'
                      : existing
                        ? `Replace ${side === 'Single' ? 'File' : side}`
                        : `Upload ${side === 'Single' ? 'Document' : side}`}
                    <input
                      type="file"
                      disabled={disabled || isBusy}
                      className="hidden"
                      onChange={(e) => {
                        void handleFileSelect(req, side, e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                );
              })}
            </div>

            {/* Uploaded Files List */}
            {docs.length > 0 && (
              <div className="mt-3 space-y-1.5">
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
                          <AlertTriangle className="size-3" /> Correction requested:{' '}
                          {d.correctionRemarks}
                        </p>
                      )}
                    </div>
                    <span className="rounded bg-[var(--gob-bg-panel)] px-2 py-0.5 text-[10px] text-[var(--gob-text-secondary)]">
                      {d.reviewStatus}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
