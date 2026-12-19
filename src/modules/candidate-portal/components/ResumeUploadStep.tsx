import {
  AlertCircle,
  ArrowRight,
  Check,
  CloudUpload,
  Eye,
  FileText,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';

import { cn } from '@/utils/cn';

import type { ResumeExtractionSummary } from '../api/referralApplication.api';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx'] as const;
const ALLOWED_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

function validateResumeFile(file: File | undefined): string | null {
  if (!file || file.size === 0) return 'Please select a valid resume file.';
  const lower = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasAllowedExt) return 'Please upload a PDF, DOC, or DOCX file.';
  if (file.type && !ALLOWED_MIMES.has(file.type.toLowerCase())) {
    return 'Please upload a PDF, DOC, or DOCX file.';
  }
  if (file.size > MAX_BYTES) return 'The resume file must be smaller than 5 MB.';
  return null;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${bytes} B`;
}

function extensionTag(fileName: string): 'PDF' | 'DOC' | 'DOCX' {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.docx')) return 'DOCX';
  if (lower.endsWith('.doc')) return 'DOC';
  return 'PDF';
}

function buildExtractedItems(extraction: ResumeExtractionSummary): Array<{ label: string; count?: number }> {
  const items: Array<{ label: string; count?: number }> = [];
  if (extraction.personalFieldsCount > 0) {
    items.push({ label: 'Personal information extracted', count: extraction.personalFieldsCount });
  }
  if (extraction.workCount > 0) {
    items.push({ label: 'Work experience extracted', count: extraction.workCount });
  }
  if (extraction.educationCount > 0) {
    items.push({ label: 'Education details extracted', count: extraction.educationCount });
  }
  if (extraction.skillsCount > 0) {
    items.push({ label: 'Skills extracted', count: extraction.skillsCount });
  }
  if (extraction.languagesCount > 0) {
    items.push({ label: 'Languages extracted', count: extraction.languagesCount });
  }
  if (extraction.certificationsCount > 0) {
    items.push({ label: 'Certifications extracted', count: extraction.certificationsCount });
  }
  if (items.length === 0 && extraction.extractedSections?.length) {
    for (const section of extraction.extractedSections) {
      items.push({ label: `${section} extracted` });
    }
  }
  return items;
}

export function ResumeUploadCard({
  fileName,
  localFile,
  uploading,
  extracting = false,
  removing,
  saving,
  extraction,
  onUpload,
  onRemove,
  onRetryExtraction,
  onBack,
  onContinue,
}: {
  fileName?: string | null;
  localFile?: File | null;
  uploading: boolean;
  extracting?: boolean;
  removing: boolean;
  saving: boolean;
  extraction?: ResumeExtractionSummary | null;
  onUpload: (file: File) => void;
  onRemove: () => void;
  onRetryExtraction?: () => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const previewUrl = useMemo(() => {
    if (!localFile) return null;
    return URL.createObjectURL(localFile);
  }, [localFile]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const processing = uploading || extracting;
  const busy = processing || removing || saving;
  const hasResume = Boolean(fileName);
  const ext = fileName ? extensionTag(fileName) : 'PDF';
  const fileSizeLabel =
    localFile && fileName && localFile.name.toLowerCase() === fileName.toLowerCase()
      ? formatBytes(localFile.size)
      : 'Uploaded resume';

  const extractionSucceeded =
    hasResume &&
    !processing &&
    (extraction?.status === 'Succeeded' || extraction?.status === 'Partial');
  const extractionFailed = hasResume && !processing && extraction?.status === 'Failed';
  const extractedItems = extractionSucceeded && extraction ? buildExtractedItems(extraction) : [];

  function handleFile(file: File | undefined) {
    const problem = validateResumeFile(file);
    if (problem) {
      setValidationError(problem);
      return;
    }
    setValidationError(null);
    if (file) onUpload(file);
  }

  function onDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!busy) setDragging(true);
  }

  function onDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setDragging(false);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (busy) return;
    handleFile(event.dataTransfer.files?.[0]);
  }

  return (
    <>
      <section className="overflow-hidden rounded-2xl border border-[#223047] bg-[#0d1526] shadow-[0_10px_32px_rgba(0,0,0,0.3)]">
        {/* Card Body */}
        <div
          className={cn(
            'grid grid-cols-1 gap-6 p-5 sm:p-7',
            extractionSucceeded && 'lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-7',
          )}
        >
          {/* Left Column – Upload */}
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <FileText className="size-5 shrink-0 text-[#f2c138]" aria-hidden />
              <h2 className="text-[20px] font-bold tracking-tight text-white">Upload your resume</h2>
            </div>
            <p className="mt-1.5 text-[14px] text-[#a8b5ca]">
              Upload a PDF, DOC, or DOCX resume (up to 5 MB). We will automatically extract your details to prefill your application.
            </p>

            {/* Drag and Drop Area */}
            <div
              role="button"
              tabIndex={busy ? -1 : 0}
              aria-label="Upload resume file"
              onClick={() => {
                if (!busy) inputRef.current?.click();
              }}
              onKeyDown={(event) => {
                if (!busy && (event.key === 'Enter' || event.key === ' ')) {
                  event.preventDefault();
                  inputRef.current?.click();
                }
              }}
              onDragOver={onDragOver}
              onDragEnter={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              className={cn(
                'mt-5 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-5 py-8 text-center transition outline-none focus-visible:border-[#f2c138] focus-visible:ring-2 focus-visible:ring-[#f2c138]/30',
                dragging
                  ? 'border-[#f2c138] bg-[#2a2212]/35 ring-2 ring-[#f2c138]/25'
                  : 'border-[#344663] bg-[#0a1322]/70 hover:border-[#eab838]/75 hover:bg-[#0e192d]/80',
                busy && 'pointer-events-none opacity-70',
              )}
            >
              <input
                ref={inputRef}
                type="file"
                className="sr-only"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                disabled={busy}
                onChange={(event) => {
                  handleFile(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />

              {processing ? (
                <Loader2 className="size-10 animate-spin text-[#f2c138]" aria-hidden />
              ) : (
                <CloudUpload className="size-11 stroke-[1.5] text-[#d5deea]" aria-hidden />
              )}

              <p className="mt-3 text-[15px] font-medium text-white">
                {processing ? 'Uploading and analyzing your resume…' : 'Drag and drop your resume here'}
              </p>
              <p className="mt-1 text-[13px] text-[#8b98ad]">or</p>

              <button
                type="button"
                disabled={busy}
                onClick={(event) => {
                  event.stopPropagation();
                  inputRef.current?.click();
                }}
                className="mt-3 inline-flex h-10 items-center gap-2 rounded-lg border border-[#eab838]/85 bg-[#231e12]/70 px-5 text-sm font-semibold text-[#f2c138] transition hover:bg-[#322916]"
              >
                <Upload className="size-4" aria-hidden />
                <span>{processing ? 'Processing…' : hasResume ? 'Replace File' : 'Choose File'}</span>
              </button>

              <p className="mt-4 text-[12.5px] text-[#9aa8bd]">
                Supported formats: PDF, DOC, DOCX{' '}
                <span className="mx-1.5 text-[#475a78]" aria-hidden>
                  |
                </span>{' '}
                Max size: 5 MB
              </p>
            </div>

            {validationError ? (
              <div
                role="alert"
                className="mt-3 flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300"
              >
                <AlertCircle className="size-4 shrink-0 text-red-400" aria-hidden />
                <span>{validationError}</span>
              </div>
            ) : null}

            {/* Uploaded Resume File Card */}
            {fileName ? (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#2a394a] bg-[#0b1525] px-4 py-3.5">
                <div className="flex min-w-0 items-center gap-3.5">
                  <span
                    className={cn(
                      'flex h-10 w-9 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold tracking-wide text-white shadow-sm',
                      ext === 'PDF' ? 'bg-[#e53935]' : 'bg-[#2563eb]',
                    )}
                    aria-hidden
                  >
                    {ext}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-medium text-white" title={fileName}>
                      {fileName}
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-[#8b98ad]">{fileSizeLabel}</p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {extractionSucceeded ? (
                    <span
                      className="mr-1 flex size-6 items-center justify-center rounded-full bg-[#22c55e] text-[#05140b]"
                      title="Resume processed"
                      aria-label="Resume processed"
                    >
                      <Check className="size-3.5 stroke-[3]" />
                    </span>
                  ) : null}
                  <button
                    type="button"
                    className="inline-flex size-9 items-center justify-center rounded-lg text-[#c5d0e0] transition hover:bg-white/[0.06] hover:text-white"
                    aria-label="Preview resume"
                    title="Preview resume"
                    onClick={() => setPreviewOpen(true)}
                  >
                    <Eye className="size-[18px]" />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    className="inline-flex size-9 items-center justify-center rounded-lg text-[#ef4444] transition hover:bg-red-500/10 hover:text-red-300 disabled:opacity-50"
                    aria-label="Remove resume"
                    title="Remove resume"
                    onClick={() => {
                      setValidationError(null);
                      onRemove();
                    }}
                  >
                    <Trash2 className="size-[18px]" />
                  </button>
                </div>
              </div>
            ) : null}

            {/* Extracting Progress Banner */}
            {processing ? (
              <div
                role="status"
                aria-live="polite"
                className="mt-4 flex items-center gap-3 rounded-xl border border-[#eab838]/75 bg-gradient-to-r from-[#231d0e]/90 via-[#1b1812]/90 to-[#11192b]/90 px-4 py-3 shadow-[0_0_24px_rgba(242,193,56,0.12)]"
              >
                <Sparkles className="size-5 shrink-0 animate-pulse text-[#f2c138]" aria-hidden />
                <div className="min-w-0 flex-1 text-sm">
                  <span className="font-semibold text-[#f7d86c]">Extracting details from your resume...</span>{' '}
                  <span className="text-[#c8d3e3]">Please wait, this will take a few seconds.</span>
                </div>
                <Loader2 className="size-4 shrink-0 animate-spin text-[#f2c138]" aria-hidden />
              </div>
            ) : null}

            {/* Extraction Failure Fallback Banner */}
            {extractionFailed ? (
              <div
                role="status"
                className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-400" aria-hidden />
                  <span>
                    {extraction?.message ||
                      "We couldn't automatically extract your resume details. You can continue by entering your information manually."}
                  </span>
                </div>
                {onRetryExtraction ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onRetryExtraction}
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-500/15 px-3 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-50"
                  >
                    <RefreshCw className="size-3.5" aria-hidden />
                    Retry Extraction
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Right Column – Resume Processed Successfully Panel OR Resume Tips */}
          {extractionSucceeded ? (
            <aside
              aria-label="Resume processing summary"
              className="flex flex-col justify-between rounded-xl border border-[#243854] bg-gradient-to-b from-[#0c1a30] to-[#091222] p-5 shadow-[0_8px_28px_rgba(0,0,0,0.28)]"
            >
              <div>
                <div className="flex flex-col items-center text-center">
                  <div className="relative flex size-16 items-center justify-center rounded-full bg-[#22c55e]/15 ring-1 ring-[#22c55e]/40">
                    <span className="flex size-12 items-center justify-center rounded-full bg-[#22c55e] text-[#04140a] shadow-[0_0_24px_rgba(34,197,94,0.45)]">
                      <Check className="size-7 stroke-[3]" aria-hidden />
                    </span>
                    <Sparkles
                      className="absolute -top-1 -right-1 size-4 text-[#f2c138]"
                      aria-hidden
                    />
                  </div>
                  <h3 className="mt-4 text-[18px] font-bold tracking-tight text-white">
                    Resume Processed Successfully!
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#a8b5ca]">
                    We have extracted the relevant details from your resume and filled the application form.
                  </p>
                </div>

                {extractedItems.length > 0 ? (
                  <ul className="mt-5 space-y-2.5 border-t border-[#1e2f47] pt-4 text-[13.5px] text-[#e2e8f2]">
                    {extractedItems.map((item) => (
                      <li key={item.label} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2.5">
                          <span
                            className="flex size-4 shrink-0 items-center justify-center rounded-full bg-[#22c55e] text-[#04140a]"
                            aria-hidden
                          >
                            <Check className="size-2.5 stroke-[3]" />
                          </span>
                          <span>{item.label}</span>
                        </span>
                        {typeof item.count === 'number' ? (
                          <span className="rounded-full bg-[#16263f] px-2 py-0.5 text-[11.5px] font-semibold text-[#9fc2f5]">
                            {item.count}
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <div className="mt-6 space-y-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={onContinue}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#f6d25a] via-[#ecc13c] to-[#dca623] px-5 text-sm font-semibold text-[#11151e] shadow-[0_4px_18px_rgba(236,193,60,0.28)] transition hover:brightness-105 active:brightness-95 disabled:opacity-50"
                >
                  <span>{saving ? 'Saving…' : 'Review & Confirm'}</span>
                  <ArrowRight className="size-4 stroke-[2.25]" aria-hidden />
                </button>
                {onRetryExtraction ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onRetryExtraction}
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-[#9aa8bd] transition hover:bg-white/[0.04] hover:text-white disabled:opacity-50"
                  >
                    <RefreshCw className="size-3.5" aria-hidden />
                    Re-extract details
                  </button>
                ) : null}
              </div>
            </aside>
          ) : null}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#1d2a40] bg-[#0b1220]/70 px-5 py-4 sm:px-7">
          <button
            type="button"
            disabled={busy}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-[#32435e] bg-[#11192b] px-5 text-sm font-medium text-[#e2e8f2] transition hover:bg-[#19243b] hover:text-white disabled:opacity-50"
            onClick={onBack}
          >
            Back
          </button>
          <button
            type="button"
            disabled={busy || !hasResume}
            className="inline-flex h-10 min-w-[175px] items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#f6d25a] via-[#ecc13c] to-[#dca623] px-6 text-sm font-semibold text-[#11151e] shadow-[0_4px_18px_rgba(236,193,60,0.25)] transition hover:brightness-105 active:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => {
              if (!hasResume) {
                setValidationError('Please upload a resume before continuing.');
                return;
              }
              onContinue();
            }}
          >
            <span>{saving ? 'Saving…' : extractionSucceeded ? 'Review & Confirm' : 'Save & Continue'}</span>
            <ArrowRight className="size-4 stroke-[2.25]" aria-hidden />
          </button>
        </div>
      </section>

      {/* Preview Modal */}
      {previewOpen && fileName ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Resume preview"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#2a394a] bg-[#0d1526] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#1d2a40] px-5 py-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <FileText className="size-4 shrink-0 text-[#f2c138]" aria-hidden />
                <p className="truncate text-sm font-semibold text-white">{fileName}</p>
              </div>
              <button
                type="button"
                className="inline-flex size-8 items-center justify-center rounded-lg text-[#9aa8bd] hover:bg-white/[0.06] hover:text-white"
                aria-label="Close preview"
                onClick={() => setPreviewOpen(false)}
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-5">
              {previewUrl && ext === 'PDF' ? (
                <iframe
                  title={fileName}
                  src={previewUrl}
                  className="h-[68vh] w-full rounded-lg border border-[#223047] bg-white"
                />
              ) : previewUrl ? (
                <div className="space-y-3 py-8 text-center">
                  <p className="text-sm text-[#c4cfdf]">
                    Inline preview is available for PDF files. You can open or download this {ext} file below.
                  </p>
                  <a
                    href={previewUrl}
                    download={fileName}
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#eab838]/80 bg-[#231e12] px-4 text-sm font-medium text-[#f2c138] hover:bg-[#322916]"
                  >
                    Open / Download {fileName}
                  </a>
                </div>
              ) : (
                <div className="space-y-2 py-8 text-center">
                  <p className="text-sm font-medium text-white">Resume saved with your application</p>
                  <p className="mx-auto max-w-md text-sm text-[#9aa8bd]">
                    {fileName} is stored securely on the server from an earlier session. Upload a new file if you want to replace or preview it in your browser.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
