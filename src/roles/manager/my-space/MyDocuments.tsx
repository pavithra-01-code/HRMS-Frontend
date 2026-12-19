import { Download, FileText, Upload } from 'lucide-react';
import { useState } from 'react';

import { DetailList } from '@/components/common/DetailList';
import { SideSheet } from '@/components/common/SideSheet';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { notify } from '@/services/notification/toast.service';
import { printStatement } from '@/utils/export/exportPdf';

import { ManagerScreen } from '../components/ManagerScreen';
import { ManagerStat } from '../components/ManagerStat';
import { SectionCard } from '../components/SectionCard';

interface DocumentRow {
  id: string;
  name: string;
  detail: string;
  status: string;
  tone: StatusTone;
}

const INITIAL: DocumentRow[] = [];

/** E-13 · My Documents. */
export default function MyDocuments() {
  const [documents, setDocuments] = useState(INITIAL);
  const [viewing, setViewing] = useState<DocumentRow | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadName, setUploadName] = useState('');

  return (
    <ManagerScreen
      title="My Documents"
      description="Identity and employment papers. Expiring files are flagged 60 days ahead."
    >
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button onClick={() => setUploadOpen(true)}>
          <Upload aria-hidden /> Upload
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <ManagerStat
          label="On file"
          value={String(documents.length)}
          footnote="Personal vault"
          icon={FileText}
        />
        <ManagerStat
          label="Expiring"
          value="1"
          footnote="Passport · 18 Nov"
          icon={FileText}
          tone="warning"
        />
        <ManagerStat
          label="Verified"
          value="2"
          footnote="PAN and Aadhaar"
          icon={FileText}
          tone="success"
        />
      </div>

      <SectionCard title="Vault">
        <ul className="divide-y">
          {documents.map((document) => (
            <li
              key={document.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
            >
              <div>
                <p className="font-medium">{document.name}</p>
                <p className="text-muted-foreground">{document.detail}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge label={document.status} tone={document.tone} />
                <Button variant="outline" size="sm" onClick={() => setViewing(document)}>
                  View
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </SectionCard>

      <SideSheet
        open={viewing !== null}
        onOpenChange={(open) => !open && setViewing(null)}
        title={viewing?.name}
        description={viewing?.detail}
        footer={
          viewing && (
            <>
              <Button variant="outline" onClick={() => setViewing(null)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  printStatement({
                    filename: `${viewing.id}.pdf`,
                    title: viewing.name,
                    subtitle: viewing.detail,
                    rows: [{ label: 'Status', value: viewing.status }],
                  });
                  notify.success('Document is ready to print', viewing.name);
                }}
              >
                <Download aria-hidden />
                Download
              </Button>
            </>
          )
        }
      >
        {viewing && (
          <DetailList
            items={[
              { label: 'Detail', value: viewing.detail },
              { label: 'Status', value: viewing.status },
            ]}
          />
        )}
      </SideSheet>

      <CompactFormSheet
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        title="Upload document"
        footer={
          <>
            <Button variant="outline" onClick={() => setUploadOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                const name = uploadName.trim() || 'Uploaded file';
                setDocuments((current) => [
                  {
                    id: `d-${Date.now()}`,
                    name,
                    detail: 'Added just now · pending review',
                    status: 'In review',
                    tone: 'warning',
                  },
                  ...current,
                ]);
                setUploadName('');
                setUploadOpen(false);
                notify.success('Document uploaded');
              }}
            >
              Upload
            </Button>
          </>
        }
      >
        <div className="space-y-1.5">
          <Label htmlFor="mgr-doc-name">Document name</Label>
          <Input
            id="mgr-doc-name"
            value={uploadName}
            onChange={(e) => setUploadName(e.target.value)}
          />
        </div>
      </CompactFormSheet>
    </ManagerScreen>
  );
}
