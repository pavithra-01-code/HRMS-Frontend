import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileText, Mail } from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { Button } from '@/components/ui/button';
import { formatDay } from '@/roles/common/hrms/statusLabel';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { growthApi, workspaceKeys } from '@/services/hrms/workspace';
import { notify } from '@/services/notification/toast.service';

type ShellProps = { title: string; description?: string; children: ReactNode };

function statusTone(status: string) {
  if (status === 'Sent' || status === 'Published') return 'success' as const;
  return 'info' as const;
}

export function EmployeeExitDocumentsPage({
  Shell,
  Section,
}: {
  Shell: (props: ShellProps) => ReactNode;
  Section: (props: { title: string; description?: string; children: ReactNode }) => ReactNode;
}) {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const query = useQuery({
    queryKey: [...workspaceKeys.all, 'my-exit-documents'] as const,
    queryFn: () => growthApi.myExitDocuments(),
  });

  async function download(documentId: string, fallbackName: string) {
    if (downloadingId) return;
    setDownloadingId(documentId);
    try {
      await growthApi.downloadMyExitDocument(documentId, fallbackName);
      notify.success('Download started');
    } catch (error) {
      notify.error(error, 'Could not download letter');
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <Shell
      title="My Exit Documents"
      description="Download your relieving and experience letters after HR publishes them. A copy is also emailed to your personal email when HR sends exit documents."
    >
      {query.isLoading ? <LoadingState variant="rows" rows={3} /> : null}
      {query.isError ? (
        <PageNotice tone="danger" title="Unable to load exit documents">
          {getErrorMessage(query.error)}
        </PageNotice>
      ) : null}

      {!query.isLoading && !query.isError && (query.data?.length ?? 0) === 0 ? (
        <EmptyState
          icon={FileText}
          title="No letters available yet"
          description="When HR publishes your relieving or experience letter, it will appear here for download and can also be sent to your personal email."
        />
      ) : null}

      {(query.data?.length ?? 0) > 0 ? (
        <Section
          title="Available letters"
          description="Relieving and experience letters stay available here for download even after they are emailed to your personal address."
        >
          <ul className="divide-y rounded-xl border bg-card">
            {query.data!.map((doc) => {
              const busy = downloadingId === doc.id;
              const fileName = `${doc.title.replace(/\s+/g, '-')}-v${doc.documentVersion}.html`;
              const emailed = Boolean(doc.sentDate) || doc.documentStatus === 'Sent';
              return (
                <li
                  key={doc.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="font-medium">{doc.title}</p>
                    <p className="text-xs text-muted-foreground">
                      Version {doc.documentVersion}
                      {doc.publishedDate
                        ? ` · Published ${formatDay(doc.publishedDate.slice(0, 10))}`
                        : ''}
                      {doc.sentDate ? ` · Emailed ${formatDay(doc.sentDate.slice(0, 10))}` : ''}
                    </p>
                    {emailed ? (
                      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                        <Mail className="size-3.5 shrink-0" aria-hidden />
                        Also sent to your personal email
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge label={doc.documentStatus} tone={statusTone(doc.documentStatus)} />
                    <Button
                      type="button"
                      size="sm"
                      disabled={!doc.canDownload || Boolean(downloadingId)}
                      aria-busy={busy}
                      onClick={() => void download(doc.id, fileName)}
                    >
                      <Download className="size-4" />
                      {busy ? 'Downloading…' : 'Download'}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>
      ) : null}
    </Shell>
  );
}
