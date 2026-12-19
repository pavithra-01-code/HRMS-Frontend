import { Download, Loader2 } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { notify } from '@/services/notification/toast.service';

interface ExportButtonProps {
  onExport: () => Promise<void> | void;
  label?: string;
}

export function ExportButton({ onExport, label = 'Export' }: ExportButtonProps) {
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setPending(true);
    try {
      await onExport();
    } catch (error) {
      notify.error(error, 'Export failed');
    } finally {
      setPending(false);
    }
  }

  return (
    <Button variant="outline" onClick={handleClick} disabled={pending}>
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Download aria-hidden />}
      {label}
    </Button>
  );
}
