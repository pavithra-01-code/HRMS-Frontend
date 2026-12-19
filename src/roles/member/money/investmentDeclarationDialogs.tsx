import { useState } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function SubmitDeclarationDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <CompactFormSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Submit declaration"
      description="Payroll will use these figures for TDS from November salary. You can upload proofs until 15 Jan 2027."
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
          >
            Submit declaration
          </Button>
        </>
      }
    />
  );
}

export function UploadProofDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (filename: string) => void;
}) {
  const [filename, setFilename] = useState('rent_receipt_oct2026.pdf');
  return (
    <CompactFormSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Upload proof"
      description="Rent receipt and health insurance premium are still missing."
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => {
              onConfirm(filename.trim() || 'proof.pdf');
              onOpenChange(false);
            }}
          >
            Upload
          </Button>
        </>
      }
    >
      <div className="space-y-1.5">
        <Label htmlFor="proof-file">File name</Label>
        <Input
          id="proof-file"
          value={filename}
          onChange={(event) => setFilename(event.target.value)}
        />
      </div>
    </CompactFormSheet>
  );
}
