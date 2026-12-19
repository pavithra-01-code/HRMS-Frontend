import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type { GlobalPayrollEmployeeImportBatch } from '@/services/hrms/globalPayroll';
import { globalPayrollApi } from '@/services/hrms/globalPayroll';

import { useWorkspaceContext } from '../context/WorkspaceContext';

export function EmployeePayrollImportDialog({
  open,
  onOpenChange,
  onImported,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported?: () => void;
}) {
  const workspace = useWorkspaceContext();
  const [file, setFile] = useState<File | null>(null);
  const [countryCode, setCountryCode] = useState('IN');
  const [preview, setPreview] = useState<GlobalPayrollEmployeeImportBatch | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onDownloadTemplate() {
    setError(null);
    try {
      await globalPayrollApi.downloadEmployeePayrollImportTemplate(countryCode);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onPreview() {
    if (!file) {
      setError('Choose an Excel file first.');
      return;
    }
    if (!workspace.organizationId || !workspace.legalEntityId) {
      setError('Select organization and legal entity in the workspace context first.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const batch = await globalPayrollApi.previewEmployeePayrollImport({
        file,
        organizationId: workspace.organizationId,
        legalEntityId: workspace.legalEntityId,
        countryCode,
      });
      setPreview(batch);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function onConfirm() {
    if (!preview) return;
    setBusy(true);
    setError(null);
    try {
      await globalPayrollApi.confirmEmployeePayrollImport(preview.id);
      onImported?.();
      onOpenChange(false);
      setPreview(null);
      setFile(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Bulk employee import</DialogTitle>
          <DialogDescription>
            Download a country/profile template, upload for row-level preview, then confirm. No
            partial inconsistent imports.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Country code</Label>
            <Input
              value={countryCode}
              maxLength={2}
              onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => void onDownloadTemplate()}>
              Download template
            </Button>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Excel file</Label>
            <Input
              type="file"
              accept=".xlsx,.xls"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>

          {preview ? (
            <div className="rounded-md border p-3 text-sm">
              <p>
                Preview · {preview.validRows} valid / {preview.errorRows} errors /{' '}
                {preview.totalRows} total
              </p>
              <ul className="mt-2 max-h-40 space-y-1 overflow-auto text-xs text-muted-foreground">
                {preview.rows.slice(0, 20).map((r) => (
                  <li key={r.rowNumber}>
                    Row {r.rowNumber} {r.employeeCode || '—'} · {r.status}
                    {r.errors.length ? ` · ${r.errors.join('; ')}` : ''}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" variant="outline" disabled={busy} onClick={() => void onPreview()}>
            Preview
          </Button>
          <Button
            type="button"
            disabled={busy || !preview || preview.errorRows > 0}
            onClick={() => void onConfirm()}
          >
            Confirm import
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
