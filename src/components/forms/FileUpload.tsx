import { Upload } from 'lucide-react';
import { useId, useState, type DragEvent } from 'react';

import { APP_CONFIG } from '@/config/app.config';
import { cn } from '@/utils/cn';
import { formatFileSize } from '@/utils/format/formatFileSize';

interface FileUploadProps {
  onFilesSelected: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  maxSizeBytes?: number;
  disabled?: boolean;
}

/** Drag-and-drop / click file picker. Uploading is done by the caller (useFileUpload). */
export function FileUpload({
  onFilesSelected,
  accept,
  multiple = false,
  maxSizeBytes = APP_CONFIG.upload.maxFileSizeBytes,
  disabled = false,
}: FileUploadProps) {
  const inputId = useId();
  const [dragging, setDragging] = useState(false);
  const [rejected, setRejected] = useState<string[]>([]);

  function handleFiles(list: FileList | null) {
    if (!list) return;
    const files = Array.from(list);
    const tooLarge = files.filter((file) => file.size > maxSizeBytes);
    setRejected(tooLarge.map((file) => file.name));
    const accepted = files.filter((file) => file.size <= maxSizeBytes);
    if (accepted.length > 0) onFilesSelected(accepted);
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    if (!disabled) handleFiles(event.dataTransfer.files);
  }

  return (
    <div className="space-y-2">
      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          'flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed p-6 text-center text-sm transition-colors',
          dragging ? 'border-primary bg-primary/5' : 'border-input hover:bg-muted/50',
          disabled && 'cursor-not-allowed opacity-50',
        )}
      >
        <Upload className="size-6 text-muted-foreground" aria-hidden />
        <span>
          <span className="font-medium text-primary">Click to upload</span> or drag and drop
        </span>
        <span className="text-xs text-muted-foreground">
          Max {formatFileSize(maxSizeBytes)} per file
        </span>
      </label>
      <input
        id={inputId}
        type="file"
        className="sr-only"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(event) => {
          handleFiles(event.target.files);
          event.target.value = '';
        }}
      />
      {rejected.length > 0 && (
        <p role="alert" className="text-xs text-destructive">
          Too large: {rejected.join(', ')}
        </p>
      )}
    </div>
  );
}
