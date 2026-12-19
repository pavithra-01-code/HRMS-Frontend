import { useRef, useState } from 'react';
import { FileUp, Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

import { globalOnboardingPortalApi } from '../../services/globalOnboarding.runtime.api';
import type { GobPortalSession } from '../../types/runtime.types';

interface CibilReportUploadBannerProps {
  token: string;
  session: GobPortalSession;
  onUploaded: (session: GobPortalSession) => void;
}

export function CibilReportUploadBanner({
  token,
  session,
  onUploaded,
}: CibilReportUploadBannerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  // Shown only when API marks CIBIL as post-submit / HR-only fallback (not when CIBIL is a journey stage).
  if (!session.cibilUploadAvailable || !session.cibilStageId || !session.hasFinalSubmitted) return null;

  async function handleFile(file: File | null) {
    if (!file || !session.cibilStageId) return;
    setUploading(true);
    try {
      await globalOnboardingPortalApi.uploadDocument(token, session.cibilStageId, {
        documentCode: 'CIBIL_REPORT',
        side: 'Single',
        file,
      });
      const refreshed = await globalOnboardingPortalApi.getSession(token);
      onUploaded(refreshed);
      toast.success('CIBIL Report uploaded. HR has been notified.');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Unable to upload CIBIL Report.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div className="mb-5 rounded-2xl border border-[var(--gob-gold)]/35 bg-[var(--gob-gold-soft)] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-sm font-semibold text-[var(--gob-text-primary)]">
            <ShieldCheck className="size-4 text-[var(--gob-gold)]" />
            CIBIL Report Upload
          </p>
          <p className="mt-1 text-[11px] text-[var(--gob-text-secondary)]">
            {session.cibilReportUploaded
              ? 'Your CIBIL Report is on file. You can replace it if HR requested a clearer copy.'
              : 'Your onboarding stages are submitted. Please upload your CIBIL credit report so HR can complete pre-hire verification.'}
          </p>
        </div>
        <label className="gob-btn-gold inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-semibold">
          {uploading ? <Loader2 className="size-3.5 animate-spin" /> : <FileUp className="size-3.5" />}
          {session.cibilReportUploaded ? 'Replace Report' : 'Upload CIBIL Report'}
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            className="hidden"
            disabled={uploading}
            onChange={(e) => void handleFile(e.target.files?.[0] ?? null)}
          />
        </label>
      </div>
    </div>
  );
}
