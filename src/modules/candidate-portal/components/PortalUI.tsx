import { Pencil, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { SearchableSelect, type SearchableOption } from "@/components/common/SearchableSelect";
import { text } from "../constants/portal.constants";

export function Field({
  label, required, children, span = 6, error, fieldId
}: { label: string; required?: boolean; children: ReactNode; span?: number; error?: string; fieldId?: string }) {
  return (
    <div className={`col-md-${span}`} id={fieldId}>
      <label className="form-label">
        {label}{required ? <span className="text-danger"> *</span> : null}
      </label>
      {children}
      {error ? <div className="invalid-feedback d-block">{error}</div> : null}
    </div>
  );
}

export function SelectField({
  label, required, span, value, options, placeholder = "Select", disabled, onChange, ariaLabel
}: {
  label: string;
  required?: boolean;
  span?: number;
  value: string;
  options: SearchableOption[];
  placeholder?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  ariaLabel?: string;
}) {
  return (
    <Field label={label} required={required} span={span}>
      <SearchableSelect ariaLabel={ariaLabel ?? label} placeholder={placeholder} value={value} options={options} disabled={disabled} onChange={onChange} />
    </Field>
  );
}

export function FileChoose({
  label, required, optional, hint = "PDF, JPG, PNG, DOC or DOCX; maximum 5 MB.", accept, fileName, disabled, error, fieldId, onFile, onReplace, onRemove, previewUrl, pendingFile, saved
}: {
  label: string;
  required?: boolean;
  optional?: boolean;
  hint?: string;
  accept?: string;
  fileName?: string | null;
  disabled?: boolean;
  error?: string;
  fieldId?: string;
  onFile: (file: File) => void;
  onReplace?: () => void;
  onRemove?: () => void;
  previewUrl?: string | null;
  pendingFile?: File | null;
  saved?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<{ url: string; name: string; kind: "image" | "pdf" | "other"; local: boolean } | null>(null);

  useEffect(() => () => {
    if (preview?.local) URL.revokeObjectURL(preview.url);
  }, [preview]);

  function openPreview() {
    const name = fileName || pendingFile?.name || "Document";
    if (pendingFile) {
      const url = URL.createObjectURL(pendingFile);
      setPreview({ url, name, kind: previewKind(pendingFile.type, pendingFile.name), local: true });
      return;
    }
    if (previewUrl) {
      setPreview({ url: previewUrl, name, kind: previewKind("", name), local: false });
      return;
    }
  }

  const isSaved = saved || Boolean(previewUrl && !pendingFile);
  return (
    <div className={`col-12 col-md-6 cand-doc-upload-field${error ? " is-invalid" : ""}`} id={fieldId}>
      <label className="form-label">
        {label}{required ? <span className="text-danger"> *</span> : null}{optional ? <span className="cand-doc-optional"> (Optional)</span> : null}
      </label>
      {fileName ? (
        <div className={`cand-doc-file-card${error ? " is-invalid" : ""}`}>
          <span className="cand-doc-file-name" title={fileName}>
            <i className={`ri-${isSaved ? "checkbox-circle-fill" : "file-text-line"} cand-doc-file-icon`} aria-hidden="true" />
            {fileName}
          </span>
          <span className="cand-doc-file-actions">
            <button type="button" className="btn btn-outline-warning btn-sm" disabled={disabled || (!pendingFile && !previewUrl)} onClick={openPreview}>Preview</button>
            {isSaved ? (
              <button type="button" className="btn btn-outline-secondary btn-sm" disabled={disabled} onClick={() => { onReplace?.(); inputRef.current?.click(); }}>Replace</button>
            ) : (
              <button type="button" className="btn btn-outline-secondary btn-sm" disabled={disabled} onClick={() => { onRemove?.(); if (!onRemove) inputRef.current && (inputRef.current.value = ""); }}>Remove</button>
            )}
          </span>
        </div>
      ) : (
        <button type="button" className={`cand-doc-choose-btn${error ? " is-invalid" : ""}`} disabled={disabled} onClick={() => inputRef.current?.click()}>Choose document</button>
      )}
      <input ref={inputRef} type="file" className="visually-hidden" accept={accept ?? ".pdf,.jpg,.jpeg,.png,.doc,.docx"} disabled={disabled} onChange={(event) => { const file = event.target.files?.[0]; if (file) onFile(file); event.target.value = ""; }} />
      {error ? <div className="invalid-feedback d-block">{error}</div> : <div className="form-text cand-doc-hint">{hint}</div>}
      {preview ? (
        <div className="cand-doc-preview-overlay" role="dialog" aria-label="Document preview">
          <div className="cand-doc-preview-dialog">
            <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
              <strong className="text-truncate">{preview.name}</strong>
              <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setPreview(null)}>Close</button>
            </div>
            {preview.kind === "image" ? <img src={preview.url} alt={preview.name} /> : null}
            {preview.kind === "pdf" ? <iframe title={preview.name} src={preview.url} /> : null}
            {preview.kind === "other" ? <p className="cand-muted mb-2">Preview is not available for this file type.</p> : null}
            <a className="btn btn-outline-warning btn-sm" href={preview.url} target="_blank" rel="noreferrer">Open / Download</a>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function previewKind(contentType: string, fileName: string): "image" | "pdf" | "other" {
  const type = contentType.toLowerCase();
  const name = fileName.toLowerCase();
  if (type.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp)$/i.test(name)) return "image";
  if (type.includes("pdf") || name.endsWith(".pdf")) return "pdf";
  return "other";
}

export function RecordTable({
  hint, addLabel, columns, rows, locked, onAdd, onEdit, empty = "No records yet."
}: {
  hint: string;
  addLabel?: string;
  columns: { key: string; label: string }[];
  rows: Record<string, unknown>[];
  locked?: boolean;
  onAdd: () => void;
  onEdit: (index: number) => void;
  empty?: string;
}) {
  return (
    <>
      <div className="cand-section-toolbar">
        <span className="cand-muted small">{hint}</span>
        <button type="button" className="btn btn-warning btn-sm" disabled={locked} onClick={onAdd}>+ {addLabel ?? "Add"}</button>
      </div>
      <div className="table-responsive">
        <table className="table table-sm cand-record-table">
          <thead>
            <tr>
              {columns.map((column) => <th key={column.key}>{column.label}</th>)}
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={columns.length + 1} className="text-center cand-muted">{empty}</td></tr>
            ) : rows.map((row, index) => (
              <tr key={text(row.entryId) || index}>
                {columns.map((column) => <td key={column.key}>{text(row[column.key]) || "—"}</td>)}
                <td className="text-end">
                  <button type="button" className="btn btn-sm btn-outline-secondary" disabled={locked} title="Edit" aria-label="Edit" onClick={() => onEdit(index)}><Pencil className="size-4" aria-hidden /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function PortalModal({
  title, open, onClose, onSave, onDelete, children, saveLabel = "Save"
}: {
  title: string;
  open: boolean;
  onClose: () => void;
  onSave: () => void;
  onDelete?: () => void;
  children: ReactNode;
  saveLabel?: string;
}) {
  if (!open) return null;
  return (
    <div className="cand-modal" role="dialog" aria-modal="true">
      <div className="cand-modal__dialog">
        <div className="cand-modal__head">
          <h3>{title}</h3>
          <button type="button" className="btn-close btn-close-white" aria-label="Close" onClick={onClose} />
        </div>
        <div className="cand-modal__body"><div className="row g-3">{children}</div></div>
        <div className="cand-modal__foot">
          {onDelete ? <button type="button" className="btn btn-outline-danger me-auto" title="Delete" aria-label="Delete" onClick={onDelete}><Trash2 className="size-4" aria-hidden /></button> : null}
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>Close</button>
          <button type="button" className="btn btn-warning" onClick={onSave}>{saveLabel}</button>
        </div>
      </div>
    </div>
  );
}

export function SignaturePad({
  disabled, onConfirm
}: { disabled?: boolean; onConfirm: (file: File) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const ratio = Math.max(window.devicePixelRatio || 1, 1);
    const width = canvas.clientWidth || 640;
    const height = canvas.clientHeight || 180;
    canvas.width = Math.floor(width * ratio);
    canvas.height = Math.floor(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#312e81";
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
  }, []);

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  function clear() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.clientWidth || 640, canvas.clientHeight || 180);
  }

  function confirm() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      onConfirm(new File([blob], "signature.png", { type: "image/png" }));
    }, "image/png");
  }

  return (
    <div>
      <canvas
        ref={canvasRef}
        className="cand-signature-canvas"
        onPointerDown={(event) => {
          if (disabled) return;
          drawing.current = true;
          const ctx = canvasRef.current?.getContext("2d");
          const { x, y } = point(event);
          ctx?.beginPath();
          ctx?.moveTo(x, y);
          (event.target as HTMLCanvasElement).setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!drawing.current || disabled) return;
          const ctx = canvasRef.current?.getContext("2d");
          const { x, y } = point(event);
          ctx?.lineTo(x, y);
          ctx?.stroke();
        }}
        onPointerUp={() => { drawing.current = false; }}
      />
      <div className="cand-media-actions mt-2">
        <button type="button" className="btn btn-outline-secondary btn-sm" disabled={disabled} onClick={clear}>Clear</button>
        <button type="button" className="btn btn-warning btn-sm" disabled={disabled} onClick={confirm}>Confirm signature</button>
      </div>
    </div>
  );
}

export function PhotoCapture({
  disabled, previewUrl, onFile
}: { disabled?: boolean; previewUrl?: string | null; onFile: (file: File) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setLive(true);
    } catch {
      fileRef.current?.click();
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setLive(false);
  }

  function capture() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return;
      onFile(new File([blob], "candidate-photo.png", { type: "image/png" }));
      stopCamera();
    }, "image/png");
  }

  return (
    <div className="cand-media-grid">
      <div className="cand-media-capture">
        <video ref={videoRef} className={`cand-photo-video${live ? "" : " d-none"}`} autoPlay playsInline muted />
        <div className="cand-media-actions">
          <button type="button" className="btn btn-outline-warning btn-sm" disabled={disabled || live} onClick={() => void startCamera()}>Camera</button>
          <button type="button" className={`btn btn-warning btn-sm${live ? "" : " d-none"}`} onClick={capture}>Capture</button>
          <button type="button" className={`btn btn-outline-secondary btn-sm${live ? "" : " d-none"}`} onClick={stopCamera}>Stop</button>
        </div>
        <div className="mt-3">
          <div className="form-label small">Upload photo</div>
          <button type="button" className="cand-doc-choose-btn" disabled={disabled} onClick={() => fileRef.current?.click()}>Choose File</button>
          <input ref={fileRef} type="file" className="visually-hidden" accept="image/png,image/jpeg,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (file) onFile(file); event.target.value = ""; }} />
          <div className="form-text cand-doc-hint mt-2">JPG, PNG or WEBP; maximum 5 MB. Click Continue to save.</div>
        </div>
      </div>
      <div className="cand-media-preview">
        <span className="cand-media-preview-label">Preview</span>
        {previewUrl ? <img src={previewUrl} alt="Candidate photo preview" /> : <div className="cand-muted small">No photo added yet.</div>}
      </div>
    </div>
  );
}
