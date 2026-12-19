import { createColumnHelper } from '@tanstack/react-table';
import { Download, Eye, FileText, Upload } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { SearchInput } from '@/components/common/SearchInput';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { CompactFormSheet, CompactSummaryCard } from '@/components/common/CompactFormSheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatDay } from '@/roles/common/hrms/statusLabel';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { profileApi, profileKeys } from '@/services/hrms/profile';
import { notify } from '@/services/notification/toast.service';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';

type ProfileDocument = {
  id: string;
  documentType?: string;
  documentName?: string;
  expiryDate?: string | null;
  fileUrl?: string | null;
  notes?: string | null;
};

const column = createColumnHelper<ProfileDocument>();

function MyDocumentsScreen() {
  const queryClient = useQueryClient();
  const list = useQuery({
    queryKey: profileKeys.section('documents'),
    queryFn: () => profileApi.list<ProfileDocument>('documents'),
  });
  const [query, setQuery] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadName, setUploadName] = useState('');
  const [uploadType, setUploadType] = useState('ID Proof');
  const fileRef = useRef<HTMLInputElement>(null);

  const upload = useMutation({
    mutationFn: async () => {
      const file = fileRef.current?.files?.[0];
      if (!file) throw new Error('Choose a file to upload');
      const name = uploadName.trim() || file.name.replace(/\.[^.]+$/, '');
      return profileApi.uploadDocument(file, {
        documentType: uploadType,
        documentName: name,
      });
    },
    onSuccess: async () => {
      notify.success('Document uploaded');
      setUploadOpen(false);
      setUploadName('');
      if (fileRef.current) fileRef.current.value = '';
      await queryClient.invalidateQueries({ queryKey: profileKeys.section('documents') });
    },
    onError: (error) => notify.error(error, 'Could not upload document'),
  });

  const rows = list.data ?? [];
  const needle = query.trim().toLowerCase();
  const visible = rows.filter((row) =>
    `${row.documentName} ${row.documentType} ${row.notes}`.toLowerCase().includes(needle),
  );

  const columns = useMemo(
    () => [
      column.accessor((row) => row.documentName ?? 'Document', {
        id: 'name',
        header: 'Document',
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FileText className="size-4" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium">{row.original.documentName || 'Untitled'}</span>
              <span className="block truncate text-xs text-muted-foreground">{row.original.documentType}</span>
            </span>
          </span>
        ),
      }),
      column.accessor('expiryDate', {
        header: 'Expiry',
        cell: ({ getValue }) => formatDay(getValue()),
      }),
      column.accessor('notes', {
        header: 'Notes',
        cell: ({ getValue }) => getValue() || '—',
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { headerClassName: 'text-right', cellClassName: 'text-right' },
        cell: ({ row }) => (
          <DataTableRowActions
            label={row.original.documentName || 'Document'}
            actions={[
              {
                label: 'View',
                icon: Eye,
                onSelect: () => {
                  if (row.original.fileUrl) window.open(row.original.fileUrl, '_blank', 'noopener');
                  else notify.warning('No file URL on this document');
                },
              },
              {
                label: 'Download',
                icon: Download,
                onSelect: () => {
                  if (row.original.fileUrl) window.open(row.original.fileUrl, '_blank', 'noopener');
                  else notify.warning('No file URL on this document');
                },
              },
            ]}
          />
        ),
      }),
    ],
    [],
  );

  return (
    <MemberScreen
      title="My documents"
      description="Identity and employment files on your profile (`/api/v1/me/profile/documents`)."
      actions={
        <Button type="button" onClick={() => setUploadOpen(true)}>
          <Upload />
          Upload document
        </Button>
      }
    >
      {list.isLoading ? <LoadingState variant="rows" /> : null}
      {list.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(list.error)}
        </p>
      ) : null}
      <DataTable
        columns={columns}
        data={visible}
        getRowId={(row) => row.id}
        empty={<EmptyState icon={FileText} title="No documents" description="Upload an ID proof or letter to get started." />}
        toolbar={(table) => (
          <DataTableToolbar table={table} search={<SearchInput onSearch={setQuery} placeholder="Search documents" />} />
        )}
      />

      <CompactFormSheet
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        title="Upload Document"
        description="PDF and images, max 5 MB. HRMS stores this on your employee profile."
        summary={<CompactSummaryCard icon={<Upload className="size-5" />} title="New document" subtitle="Employee profile" />}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button>
            <Button type="button" disabled={upload.isPending} onClick={() => upload.mutate()}>Upload</Button>
          </>
        }
      >
        <div className="space-y-1.5">
          <Label htmlFor="doc-type">Document type</Label>
          <Input id="doc-type" value={uploadType} onChange={(event) => setUploadType(event.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="doc-name">Document name</Label>
          <Input id="doc-name" value={uploadName} onChange={(event) => setUploadName(event.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="doc-file">File</Label>
          <Input id="doc-file" ref={fileRef} type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" />
        </div>
      </CompactFormSheet>
    </MemberScreen>
  );
}

export default memberOnly(MyDocumentsScreen, 'E-13', 'My Documents');
