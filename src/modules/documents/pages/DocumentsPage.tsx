import { differenceInCalendarDays } from 'date-fns';
import { CalendarClock, FileCheck2, FileSignature, Files, Upload } from 'lucide-react';
import { useCallback, useState } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { usePageTitle } from '@/hooks/ui/usePageTitle';

import { DocumentLibraryTable } from '../components/DocumentLibraryTable';
import { DocumentPreviewDialog } from '../components/DocumentPreviewDialog';
import { EnvelopeSheet } from '../components/EnvelopeSheet';
import { EnvelopesTable } from '../components/EnvelopesTable';
import { SignatureRequestDialog } from '../components/SignatureRequestDialog';
import { UploadDocumentDialog } from '../components/UploadDocumentDialog';
import {
  DOCUMENT_ROUTES,
  DOCUMENT_TABS,
  EXPIRY_WARNING_DAYS,
} from '../constants/documents.constants';
import {
  useDocumentLibrary,
  useEnvelopes,
  useRemindSigners,
  useVoidEnvelope,
} from '../hooks/useDocuments';
import type { Envelope, HrDocument } from '../types/documents.types';

/** HR-6: the document library and e-signature requests. */
export default function DocumentsPage() {
  const title = useNavItemLabel(DOCUMENT_ROUTES.library, 'Documents & e-Sign');
  usePageTitle(title);

  const library = useDocumentLibrary();
  const envelopes = useEnvelopes();
  const remind = useRemindSigners();
  const voidEnvelope = useVoidEnvelope();
  const [tab, setTab] = useState<string>(DOCUMENT_TABS.LIBRARY);
  const [uploading, setUploading] = useState(false);
  const [signing, setSigning] = useState<{ document?: HrDocument } | null>(null);
  const [viewing, setViewing] = useState<HrDocument | null>(null);
  const [opened, setOpened] = useState<Envelope | null>(null);
  const [voiding, setVoiding] = useState<Envelope | null>(null);

  const documents = library.data?.documents ?? [];
  const allEnvelopes = envelopes.data?.envelopes ?? [];
  const outForSignature = allEnvelopes.filter((e) => e.status === 'OUT_FOR_SIGNATURE').length;
  const today = new Date();
  const expiring = documents.filter((document) => {
    if (!document.expiresOn) return false;
    const days = differenceInCalendarDays(new Date(document.expiresOn), today);
    return days <= EXPIRY_WARNING_DAYS;
  }).length;

  const requestSignature = useCallback((document: HrDocument) => setSigning({ document }), []);

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Every employee file and company policy in one place, with e-signatures built in."
        actions={
          <>
            <Button variant="outline" onClick={() => setSigning({})} disabled={!library.data}>
              <FileSignature aria-hidden />
              Request signature
            </Button>
            <Button onClick={() => setUploading(true)}>
              <Upload aria-hidden />
              Upload document
            </Button>
          </>
        }
      />

      <StatGrid>
        <KpiCard
          label="Documents"
          value={String(documents.length)}
          icon={Files}
          tone="primary"
          footnote="Policies and employee files"
        />
        <KpiCard
          label="Awaiting signature"
          value={String(outForSignature)}
          icon={FileSignature}
          tone="warning"
          footnote="Out with signers now"
        />
        <KpiCard
          label="Expiring or expired"
          value={String(expiring)}
          icon={CalendarClock}
          tone="danger"
          footnote={`Within ${EXPIRY_WARNING_DAYS} days`}
        />
        <KpiCard
          label="Signed this month"
          value={String(envelopes.data?.signedThisMonth ?? 0)}
          icon={FileCheck2}
          tone="success"
          footnote="Completed requests"
        />
      </StatGrid>

      <Tabs value={tab} onValueChange={setTab} className="gap-4">
        <TabsList>
          <TabsTrigger value={DOCUMENT_TABS.LIBRARY} className="px-4">
            Library
          </TabsTrigger>
          <TabsTrigger value={DOCUMENT_TABS.ESIGN} className="gap-2 px-4">
            e-Sign requests
            {outForSignature > 0 && (
              <Badge className="h-5 min-w-5 rounded-full px-1.5 text-[11px]">
                {outForSignature}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>
        <TabsContent value={DOCUMENT_TABS.LIBRARY}>
          <QueryState query={library} loading={<LoadingState variant="page" />}>
            {(data) => (
              <DocumentLibraryTable
                documents={data.documents}
                onView={setViewing}
                onRequestSignature={requestSignature}
              />
            )}
          </QueryState>
        </TabsContent>
        <TabsContent value={DOCUMENT_TABS.ESIGN}>
          <QueryState query={envelopes} loading={<LoadingState variant="page" />}>
            {(data) => (
              <EnvelopesTable
                envelopes={data.envelopes}
                onOpen={setOpened}
                onRemind={remind.mutate}
                onVoid={setVoiding}
              />
            )}
          </QueryState>
        </TabsContent>
      </Tabs>

      <UploadDocumentDialog open={uploading} onOpenChange={setUploading} />
      <DocumentPreviewDialog
        document={viewing}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <SignatureRequestDialog
        open={signing !== null}
        onOpenChange={(open) => !open && setSigning(null)}
        documents={documents}
        document={signing?.document}
      />
      <EnvelopeSheet
        envelope={opened}
        onOpenChange={(open) => !open && setOpened(null)}
        onRemind={remind.mutate}
        reminding={remind.isPending}
      />
      <ConfirmDialog
        open={voiding !== null}
        onOpenChange={(open) => !open && setVoiding(null)}
        title="Void this signature request?"
        description={
          voiding && `Signers can no longer sign “${voiding.title}”. This cannot be undone.`
        }
        confirmLabel="Void request"
        destructive
        onConfirm={() => voiding && voidEnvelope.mutateAsync(voiding)}
      />
    </PageTransition>
  );
}
