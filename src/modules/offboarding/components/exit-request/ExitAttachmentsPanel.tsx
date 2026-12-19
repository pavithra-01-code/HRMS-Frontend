import { CheckCircle2, Trash2 } from 'lucide-react';

import { FileUpload } from '@/components/forms/FileUpload';
import { Button } from '@/components/ui/button';
import type { ExitAttachment } from '@/services/hrms/workspace';
import { cn } from '@/utils/cn';
import { formatFileSize } from '@/utils/format/formatFileSize';

import { exitGlass } from './exitGlass';

type Props = {
  items: ExitAttachment[];
  canEdit: boolean;
  busy?: boolean;
  onUpload: (files: File[]) => void;
  onRemove: (id: string) => void;
};

export function ExitAttachmentsPanel({ items, canEdit, busy, onUpload, onRemove }: Props) {
  return (
    <div className={cn(exitGlass, 'p-4 sm:p-5')}>
      <p className="text-sm font-semibold">Attachments (optional)</p>
      <p className="mt-1 text-xs text-muted-foreground">
        Supports PDF, JPG, PNG up to 10 MB. Common: resignation letter, handover notes.
      </p>

      {canEdit ? (
        <div className="mt-3">
          <FileUpload
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            multiple
            maxSizeBytes={10 * 1024 * 1024}
            disabled={busy}
            onFilesSelected={onUpload}
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {['Resignation letter', 'Handover notes'].map((label) => (
              <span
                key={label}
                className="rounded-full border border-dashed px-2.5 py-1 text-xs text-muted-foreground"
              >
                {label}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {items.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">{item.fileName}</p>
                <p className="text-xs text-muted-foreground">{formatFileSize(item.fileSizeBytes)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <span className="inline-flex items-center gap-1 text-xs text-success">
                  <CheckCircle2 className="size-3.5" aria-hidden />
                  Uploaded
                </span>
                {canEdit ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-8 text-destructive"
                    disabled={busy}
                    aria-label={`Remove ${item.fileName}`}
                    onClick={() => onRemove(item.id)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">No files uploaded yet.</p>
      )}
    </div>
  );
}
