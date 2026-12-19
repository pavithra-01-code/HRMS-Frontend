import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, ArrowUp, Copy, Pencil, Plus, Trash2, X } from 'lucide-react';

import {
  DOCUMENT_CONDITION_PRESETS,
  DOCUMENT_FORMAT_OPTIONS,
  type GobDocumentRequirement,
} from '../../types/stageConfiguration.types';

interface DocumentRequirementsEditorProps {
  title?: string;
  documents: GobDocumentRequirement[];
  compact?: boolean;
  onChange: (next: GobDocumentRequirement[]) => void;
}

function makeCode(name: string): string {
  return name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
}

export function DocumentRequirementsEditor({
  title = 'Required Documents',
  documents,
  compact = false,
  onChange,
}: DocumentRequirementsEditorProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<GobDocumentRequirement | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GobDocumentRequirement | null>(null);

  function updateDoc(id: string, patch: Partial<GobDocumentRequirement>) {
    onChange(documents.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  }

  function handleSaveDoc(doc: GobDocumentRequirement) {
    const exists = documents.some((d) => d.id === doc.id);
    if (exists) {
      onChange(documents.map((d) => (d.id === doc.id ? doc : d)));
    } else {
      onChange([...documents, { ...doc, sortOrder: documents.length + 1 }]);
    }
    setDrawerOpen(false);
    setEditingDoc(null);
  }

  function handleDuplicate(doc: GobDocumentRequirement) {
    const copy: GobDocumentRequirement = {
      ...doc,
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${doc.name} (Copy)`,
      code: `${doc.code}_COPY`,
      sortOrder: documents.length + 1,
    };
    onChange([...documents, copy]);
  }

  function handleMove(idx: number, delta: number) {
    const target = idx + delta;
    if (target < 0 || target >= documents.length) return;
    const next = [...documents];
    const [moved] = next.splice(idx, 1);
    if (!moved) return;
    next.splice(target, 0, moved);
    onChange(next.map((d, i) => ({ ...d, sortOrder: i + 1 })));
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-semibold text-[var(--gob-text-primary)]">{title}</h4>
        <button
          type="button"
          onClick={() => {
            setEditingDoc(null);
            setDrawerOpen(true);
          }}
          className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium"
        >
          <Plus className="size-3.5" />
          Add Document
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)]">
        <div className="gob-scrollbar overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--gob-border)] bg-[var(--gob-bg-primary)] text-[11px] text-[var(--gob-text-secondary)]">
                <th className="w-9 px-2.5 py-2 text-center">On</th>
                <th className="px-2.5 py-2 font-medium">Document Name</th>
                <th className="w-20 px-2.5 py-2 text-center font-medium">Mandatory</th>
                <th className="w-48 px-2.5 py-2 font-medium">Conditions</th>
                <th className="w-28 px-2.5 py-2 font-medium">Allowed Formats</th>
                <th className="w-20 px-2.5 py-2 text-center font-medium">Max Size</th>
                <th className="w-24 px-2.5 py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--gob-border)]">
              {documents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-xs text-[var(--gob-text-muted)]">
                    No document requirements configured for this stage yet. Click{' '}
                    <strong className="text-[var(--gob-gold-light)]">+ Add Document</strong> to add one.
                  </td>
                </tr>
              ) : (
                documents.map((doc, idx) => {
                  const conditionOptions = Array.from(
                    new Set([...DOCUMENT_CONDITION_PRESETS, doc.condition].filter(Boolean)),
                  );
                  return (
                    <tr
                      key={doc.id}
                      className={`transition-colors hover:bg-[var(--gob-bg-card-hover)] ${
                        doc.enabled ? 'bg-[var(--gob-bg-panel)]' : 'bg-[var(--gob-bg-primary)] opacity-60'
                      }`}
                    >
                      <td className="px-2.5 py-2 text-center">
                        <input
                          type="checkbox"
                          checked={doc.enabled}
                          onChange={(e) => updateDoc(doc.id, { enabled: e.target.checked })}
                          aria-label={`Enable ${doc.name}`}
                          className="size-3.5 cursor-pointer accent-[#D4AF37]"
                        />
                      </td>
                      <td className="px-2.5 py-2">
                        <p className="font-medium text-[var(--gob-text-primary)]">{doc.name}</p>
                        {!compact && (
                          <p className="font-mono text-[10px] text-[var(--gob-text-muted)]">
                            {doc.code} · {doc.category}
                            {doc.verificationRequired ? ' · HR Verify' : ''}
                          </p>
                        )}
                      </td>
                      <td className="px-2.5 py-2 text-center">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={doc.mandatory}
                          aria-label={`Toggle mandatory for ${doc.name}`}
                          data-checked={doc.mandatory ? 'true' : 'false'}
                          onClick={() => updateDoc(doc.id, { mandatory: !doc.mandatory })}
                          className="gob-switch"
                        >
                          <span className="gob-switch-thumb" />
                        </button>
                      </td>
                      <td className="px-2.5 py-2">
                        <select
                          aria-label={`Condition for ${doc.name}`}
                          value={doc.condition}
                          onChange={(e) => updateDoc(doc.id, { condition: e.target.value })}
                          className="gob-input h-7 w-full rounded-md px-2 text-[11px]"
                        >
                          {conditionOptions.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-2.5 py-2 text-[11px] text-[var(--gob-text-secondary)]">
                        {(doc.allowedFormats ?? ['PDF']).join(', ')}
                      </td>
                      <td className="px-2.5 py-2 text-center text-[11px] tabular-nums text-[var(--gob-text-secondary)]">
                        {doc.maxSizeMb} MB
                      </td>
                      <td className="px-2.5 py-2">
                        <div className="flex items-center justify-end gap-0.5">
                          {!compact && (
                            <>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMove(idx, -1)}
                                title="Move Up"
                                className="flex size-6 items-center justify-center rounded text-[var(--gob-text-muted)] hover:bg-[var(--gob-bg-card)] hover:text-[var(--gob-text-primary)] disabled:opacity-30"
                              >
                                <ArrowUp className="size-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === documents.length - 1}
                                onClick={() => handleMove(idx, 1)}
                                title="Move Down"
                                className="flex size-6 items-center justify-center rounded text-[var(--gob-text-muted)] hover:bg-[var(--gob-bg-card)] hover:text-[var(--gob-text-primary)] disabled:opacity-30"
                              >
                                <ArrowDown className="size-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDuplicate(doc)}
                                title="Duplicate Document"
                                className="flex size-6 items-center justify-center rounded text-[var(--gob-text-muted)] hover:bg-[var(--gob-bg-card)] hover:text-[var(--gob-gold-light)]"
                              >
                                <Copy className="size-3" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDoc(doc);
                              setDrawerOpen(true);
                            }}
                            title="Edit Document"
                            aria-label={`Edit ${doc.name}`}
                            className="flex size-6 items-center justify-center rounded text-[var(--gob-gold-secondary)] hover:bg-[var(--gob-gold-soft)] hover:text-[var(--gob-gold-light)]"
                          >
                            <Pencil className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(doc)}
                            title="Remove Document"
                            aria-label={`Remove ${doc.name}`}
                            className="flex size-6 items-center justify-center rounded text-[var(--gob-text-muted)] hover:bg-red-500/15 hover:text-red-400"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Document Compact Right Drawer */}
      <DocumentConfigurationDrawer
        open={drawerOpen}
        initialDoc={editingDoc}
        existingCodes={documents
          .filter((d) => d.id !== editingDoc?.id)
          .map((d) => d.code.toUpperCase())}
        onClose={() => {
          setDrawerOpen(false);
          setEditingDoc(null);
        }}
        onSave={handleSaveDoc}
      />

      {/* Confirm Remove Document */}
      {deleteTarget &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[1px]"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) setDeleteTarget(null);
            }}
          >
            <div className="gob-theme w-full max-w-sm overflow-hidden rounded-2xl border border-[var(--gob-border-strong)] bg-[var(--gob-bg-secondary)] shadow-2xl">
              <div className="border-b border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
                <h4 className="text-sm font-semibold text-[var(--gob-text-primary)]">
                  Remove Document Requirement?
                </h4>
              </div>
              <div className="space-y-3 p-4 text-xs text-[var(--gob-text-secondary)]">
                <p>
                  Remove <strong className="text-[var(--gob-text-primary)]">{deleteTarget.name}</strong> from
                  this stage? Remember to save the stage to persist changes.
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(null)}
                    className="gob-btn-ghost h-8 rounded-lg px-3 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(documents.filter((d) => d.id !== deleteTarget.id));
                      setDeleteTarget(null);
                    }}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-500/40 bg-red-500/20 px-3 text-xs font-semibold text-red-300 hover:bg-red-500/30"
                  >
                    <Trash2 className="size-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

function DocumentConfigurationDrawer({
  open,
  initialDoc,
  existingCodes,
  onClose,
  onSave,
}: {
  open: boolean;
  initialDoc: GobDocumentRequirement | null;
  existingCodes: string[];
  onClose: () => void;
  onSave: (doc: GobDocumentRequirement) => void;
}) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [category, setCategory] = useState('Identity');
  const [description, setDescription] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [mandatory, setMandatory] = useState(true);
  const [condition, setCondition] = useState('Always');
  const [candidateUpload, setCandidateUpload] = useState(true);
  const [hrUpload, setHrUpload] = useState(true);
  const [allowMultipleFiles, setAllowMultipleFiles] = useState(false);
  const [frontBackUpload, setFrontBackUpload] = useState(false);
  const [collectDocumentNumber, setCollectDocumentNumber] = useState(false);
  const [collectIssueDate, setCollectIssueDate] = useState(false);
  const [collectExpiryDate, setCollectExpiryDate] = useState(false);
  const [validateExpiry, setValidateExpiry] = useState(false);
  const [verificationRequired, setVerificationRequired] = useState(true);
  const [reviewer, setReviewer] = useState('HR Admin');
  const [approvalRequired, setApprovalRequired] = useState(false);
  const [allowedFormats, setAllowedFormats] = useState<string[]>(['JPG', 'PNG', 'PDF']);
  const [maxSizeMb, setMaxSizeMb] = useState(5);
  const [minFiles, setMinFiles] = useState(1);
  const [maxFiles, setMaxFiles] = useState(2);
  const [instructions, setInstructions] = useState('');
  const [minExpiryMonths, setMinExpiryMonths] = useState<string>('');
  const [conditionalFieldCode, setConditionalFieldCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialDoc) {
      setName(initialDoc.name);
      setCode(initialDoc.code);
      setCategory(initialDoc.category || 'Identity');
      setDescription(initialDoc.description ?? '');
      setEnabled(initialDoc.enabled);
      setMandatory(initialDoc.mandatory);
      setCondition(initialDoc.condition || 'Always');
      setCandidateUpload(initialDoc.candidateUpload);
      setHrUpload(initialDoc.hrUpload);
      setAllowMultipleFiles(initialDoc.allowMultipleFiles);
      setFrontBackUpload(initialDoc.frontBackUpload);
      setCollectDocumentNumber(initialDoc.collectDocumentNumber);
      setCollectIssueDate(initialDoc.collectIssueDate);
      setCollectExpiryDate(initialDoc.collectExpiryDate);
      setValidateExpiry(initialDoc.validateExpiry);
      setVerificationRequired(initialDoc.verificationRequired);
      setReviewer(initialDoc.reviewer ?? 'HR Admin');
      setApprovalRequired(initialDoc.approvalRequired);
      setAllowedFormats(initialDoc.allowedFormats?.length ? initialDoc.allowedFormats : ['JPG', 'PNG', 'PDF']);
      setMaxSizeMb(initialDoc.maxSizeMb || 5);
      setMinFiles(initialDoc.minFiles ?? 1);
      setMaxFiles(initialDoc.maxFiles ?? 2);
      setInstructions(initialDoc.instructions ?? '');
      setMinExpiryMonths(initialDoc.minExpiryMonths != null ? String(initialDoc.minExpiryMonths) : '');
      setConditionalFieldCode(initialDoc.conditionalFieldCode ?? '');
    } else {
      setName('');
      setCode('');
      setCategory('Identity');
      setDescription('');
      setEnabled(true);
      setMandatory(true);
      setCondition('Always');
      setCandidateUpload(true);
      setHrUpload(true);
      setAllowMultipleFiles(false);
      setFrontBackUpload(false);
      setCollectDocumentNumber(false);
      setCollectIssueDate(false);
      setCollectExpiryDate(false);
      setValidateExpiry(false);
      setVerificationRequired(true);
      setReviewer('HR Admin');
      setApprovalRequired(false);
      setAllowedFormats(['JPG', 'PNG', 'PDF']);
      setMaxSizeMb(5);
      setMinFiles(1);
      setMaxFiles(2);
      setInstructions('');
    }
  }, [open, initialDoc]);

  if (!open || typeof document === 'undefined') return null;

  function toggleFormat(fmt: string) {
    setAllowedFormats((prev) =>
      prev.includes(fmt) ? prev.filter((f) => f !== fmt) : [...prev, fmt],
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanCode = (code.trim() ? makeCode(code) : makeCode(cleanName)) || 'DOCUMENT';
    if (!cleanName) {
      setError('Document name is required.');
      return;
    }
    if (existingCodes.includes(cleanCode)) {
      setError(`Document code "${cleanCode}" already exists in this stage.`);
      return;
    }
    if (allowedFormats.length === 0) {
      setError('Select at least one allowed file format.');
      return;
    }
    if (maxSizeMb < 1 || maxSizeMb > 50) {
      setError('Maximum file size must be between 1 MB and 50 MB.');
      return;
    }

    onSave({
      id: initialDoc?.id ?? `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: cleanCode,
      name: cleanName,
      description: description.trim() || null,
      category: category.trim() || 'Identity',
      enabled,
      mandatory,
      condition: condition.trim() || 'Always',
      candidateUpload,
      hrUpload,
      allowMultipleFiles,
      frontBackUpload,
      collectDocumentNumber,
      collectIssueDate,
      collectExpiryDate,
      validateExpiry,
      verificationRequired,
      reviewer: reviewer.trim() || 'HR Admin',
      approvalRequired,
      allowedFormats,
      maxSizeMb,
      minFiles,
      maxFiles,
      instructions: instructions.trim() || null,
      sortOrder: initialDoc?.sortOrder ?? 1,
      minExpiryMonths: minExpiryMonths.trim() ? Number(minExpiryMonths) || null : null,
      conditionalFieldCode: conditionalFieldCode.trim() || null,
    });
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={initialDoc ? `Edit ${initialDoc.name}` : 'Add Document Requirement'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="gob-theme flex h-full w-full max-w-[460px] flex-col border-l border-[var(--gob-border-strong)] bg-[var(--gob-bg-secondary)] shadow-2xl">
        <div className="flex items-start justify-between gap-2 border-b border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
              {initialDoc ? `Edit Document: ${initialDoc.name}` : 'Add Document Requirement'}
            </h3>
            <p className="mt-0.5 text-[11px] text-[var(--gob-text-secondary)]">
              Configure upload rules, allowed formats, expiry checks, and review settings.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-7 items-center justify-center rounded-lg border border-[var(--gob-border)] text-[var(--gob-text-secondary)]"
          >
            <X className="size-3.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="gob-scrollbar flex-1 space-y-3.5 overflow-y-auto p-4">
            {error && (
              <div className="rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Document Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!initialDoc) setCode(makeCode(e.target.value));
                  }}
                  placeholder="e.g. Aadhaar Card"
                  className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Document Code *
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="AADHAAR_CARD"
                  className="gob-input h-8 w-full rounded-lg px-2.5 font-mono text-xs uppercase"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Category
                </label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Reviewer Role
                </label>
                <input
                  type="text"
                  value={reviewer}
                  onChange={(e) => setReviewer(e.target.value)}
                  className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                Applicability Condition
              </label>
              <input
                type="text"
                list="gob-doc-condition-presets"
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
              />
              <datalist id="gob-doc-condition-presets">
                {DOCUMENT_CONDITION_PRESETS.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </div>

            {/* Allowed Formats */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                Allowed Formats *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {DOCUMENT_FORMAT_OPTIONS.map((fmt) => {
                  const active = allowedFormats.includes(fmt);
                  return (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => toggleFormat(fmt)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? 'border-[var(--gob-gold)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]'
                          : 'border-[var(--gob-border)] bg-[var(--gob-bg-card)] text-[var(--gob-text-secondary)]'
                      }`}
                    >
                      {fmt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Max Size (MB)
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={maxSizeMb}
                  onChange={(e) => setMaxSizeMb(Number(e.target.value) || 5)}
                  className="gob-input h-8 w-full rounded-lg px-2 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Min Files
                </label>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={minFiles}
                  onChange={(e) => setMinFiles(Number(e.target.value) || 0)}
                  className="gob-input h-8 w-full rounded-lg px-2 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Max Files
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={maxFiles}
                  onChange={(e) => setMaxFiles(Number(e.target.value) || 1)}
                  className="gob-input h-8 w-full rounded-lg px-2 text-xs"
                />
              </div>
            </div>

            {/* Behavior Toggles */}
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { label: 'Enabled', val: enabled, set: setEnabled },
                { label: 'Mandatory', val: mandatory, set: setMandatory },
                { label: 'Candidate Upload', val: candidateUpload, set: setCandidateUpload },
                { label: 'HR Upload', val: hrUpload, set: setHrUpload },
                { label: 'Multiple Files', val: allowMultipleFiles, set: setAllowMultipleFiles },
                { label: 'Front/Back Upload', val: frontBackUpload, set: setFrontBackUpload },
                { label: 'Document Number', val: collectDocumentNumber, set: setCollectDocumentNumber },
                { label: 'Issue Date', val: collectIssueDate, set: setCollectIssueDate },
                { label: 'Expiry Date', val: collectExpiryDate, set: setCollectExpiryDate },
                { label: 'Expiry Validation', val: validateExpiry, set: setValidateExpiry },
                { label: 'HR Verification', val: verificationRequired, set: setVerificationRequired },
                { label: 'Approval Gate', val: approvalRequired, set: setApprovalRequired },
              ].map((t) => (
                <div
                  key={t.label}
                  className="gob-card flex h-9 items-center justify-between gap-2 rounded-lg px-2.5"
                >
                  <span className="truncate text-[11px] text-[var(--gob-text-primary)]">{t.label}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={t.val}
                    data-checked={t.val ? 'true' : 'false'}
                    onClick={() => t.set((v) => !v)}
                    className="gob-switch"
                  >
                    <span className="gob-switch-thumb" />
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Min Expiry Validity (Months)
                </label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={minExpiryMonths}
                  onChange={(e) => setMinExpiryMonths(e.target.value)}
                  placeholder="e.g., 6 (UAE Passport)"
                  className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Conditional Trigger Field Code
                </label>
                <input
                  value={conditionalFieldCode}
                  onChange={(e) => setConditionalFieldCode(e.target.value)}
                  placeholder="e.g., UAN_NUMBER"
                  className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                Candidate Upload Instructions
              </label>
              <textarea
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Instructions displayed beside this upload slot..."
                className="gob-input w-full rounded-lg px-2.5 py-1.5 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
            <button
              type="button"
              onClick={onClose}
              className="gob-btn-ghost h-8 rounded-lg px-3 text-xs font-medium"
            >
              Cancel
            </button>
            <button type="submit" className="gob-btn-gold h-8 rounded-lg px-4 text-xs">
              {initialDoc ? 'Update Document' : 'Add Document'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
