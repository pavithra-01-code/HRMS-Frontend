import { differenceInCalendarDays } from 'date-fns';
import { Download, FileImage, X } from 'lucide-react';

import { CategoryTag } from '@/components/common/CategoryTag';
import { DetailList } from '@/components/common/DetailList';
import { DocumentFrame } from '@/components/common/DocumentFrame';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { notify } from '@/services/notification/toast.service';
import { formatFileSize } from '@/utils/format/formatFileSize';

import {
  DOCUMENT_CATEGORY_META,
  EXPIRY_WARNING_DAYS,
  FILE_KIND_META,
} from '../constants/documents.constants';
import type { HrDocument } from '../types/documents.types';
import { FileKindIcon } from './FileKindIcon';

const titleOf = (name: string) => name.replace(/\.[^.]+$/, '');

function ExpiryBadge({ expiresOn }: { expiresOn?: string }) {
  if (!expiresOn) return null;
  const days = differenceInCalendarDays(new Date(expiresOn), new Date());
  if (days < 0) return <StatusBadge tone="danger" label="Expired" />;
  if (days <= EXPIRY_WARNING_DAYS) return <StatusBadge tone="warning" label={`In ${days} days`} />;
  return null;
}

function RecordDetails({ document }: { document: HrDocument }) {
  const format = useFormatters();
  const meta = DOCUMENT_CATEGORY_META[document.category];
  return (
    <DetailList
      items={[
        {
          label: 'Belongs to',
          value: document.owner
            ? `${document.owner.fullName} · ${document.owner.code}`
            : 'Company-wide',
        },
        {
          label: 'Category',
          value: <CategoryTag label={meta.label} icon={meta.icon} tone={meta.tone} />,
        },
        {
          label: 'Format',
          value: `${FILE_KIND_META[document.kind].ext.toUpperCase()} · ${formatFileSize(document.sizeBytes)}`,
        },
        {
          label: 'Uploaded',
          value: `${format.dateTime(document.uploadedAt)} by ${document.uploadedBy}`,
        },
        {
          label: 'Expiry',
          value: document.expiresOn ? (
            <span className="inline-flex items-center gap-2">
              {format.date(document.expiresOn)}
              <ExpiryBadge expiresOn={document.expiresOn} />
            </span>
          ) : (
            'No expiry'
          ),
        },
      ]}
    />
  );
}

function ImagePlaceholder({ document }: { document: HrDocument }) {
  return (
    <div className="space-y-4 rounded-lg border bg-card p-4 shadow-xs sm:p-6">
      <div className="flex h-56 w-full flex-col sm:h-64 items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/50 px-6 text-center">
        <FileImage className="size-10 text-muted-foreground" aria-hidden />
        <p className="text-sm font-medium">{document.name}</p>
        <p className="max-w-sm text-xs text-muted-foreground">
          The scanned image isn&apos;t available to preview here. Download the file to see it at
          full size.
        </p>
      </div>
      <RecordDetails document={document} />
    </div>
  );
}

function DocumentSummary({ document }: { document: HrDocument }) {
  const format = useFormatters();
  const category = DOCUMENT_CATEGORY_META[document.category].label;
  return (
    <DocumentFrame className="mx-auto max-w-3xl">
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          {category}
        </p>
        <h2 className="text-lg font-semibold">{titleOf(document.name)}</h2>
      </div>
      <p>
        {document.owner
          ? `Filed to the employee record of ${document.owner.fullName} (${document.owner.code}) under ${category.toLowerCase()}.`
          : `A company-wide document, filed under ${category.toLowerCase()}.`}{' '}
        Uploaded by {document.uploadedBy} on {format.date(document.uploadedAt)}
        {document.expiresOn ? ` and valid until ${format.date(document.expiresOn)}.` : '.'}
      </p>
      <div className="border-t pt-4">
        <RecordDetails document={document} />
      </div>
      <p className="text-xs text-muted-foreground">
        This is the document&apos;s record summary. Download the original file to read it in full.
      </p>
    </DocumentFrame>
  );
}

function PreviewBody({ document }: { document: HrDocument }) {
  if (document.url && document.kind === 'IMAGE') {
    return (
      <img
        src={document.url}
        alt={document.name}
        className="mx-auto h-auto w-full rounded-lg bg-card object-contain shadow-xs"
      />
    );
  }
  if (document.url && document.kind === 'PDF') {
    return (
      <iframe
        src={document.url}
        title={`${document.name} preview`}
        className="h-[65vh] w-full rounded-lg border bg-white"
      />
    );
  }
  return document.kind === 'IMAGE' ? (
    <ImagePlaceholder document={document} />
  ) : (
    <DocumentSummary document={document} />
  );
}

interface DocumentPreviewDialogProps {
  document: HrDocument | null;
  onOpenChange: (open: boolean) => void;
}

export function DocumentPreviewDialog({ document, onOpenChange }: DocumentPreviewDialogProps) {
  const format = useFormatters();

  return (
    <Dialog open={document !== null} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[85vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl"
      >
        {document && (
          <>
            <DialogHeader className="flex-row items-center gap-3 border-b px-4 py-3 text-left sm:px-5">
              <FileKindIcon kind={document.kind} />
              <div className="min-w-0 flex-1 space-y-1">
                <DialogTitle className="truncate text-base">{document.name}</DialogTitle>
                <DialogDescription className="truncate text-xs">
                  {DOCUMENT_CATEGORY_META[document.category].label} ·{' '}
                  {formatFileSize(document.sizeBytes)} · Uploaded{' '}
                  {format.date(document.uploadedAt)}
                </DialogDescription>
              </div>
              <DialogClose asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Close preview">
                  <X aria-hidden />
                </Button>
              </DialogClose>
            </DialogHeader>
            <div className="min-h-0 flex-1 overflow-y-auto bg-muted/40 p-3 sm:p-6">
              <PreviewBody document={document} />
            </div>
            <DialogFooter className="border-t px-4 py-3 sm:px-5">
              <DialogClose asChild>
                <Button variant="outline">Close</Button>
              </DialogClose>
              <Button onClick={() => notify.info(`Downloading ${document.name}`)}>
                <Download aria-hidden />
                Download
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
