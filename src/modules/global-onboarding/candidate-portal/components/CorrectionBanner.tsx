import { AlertTriangle } from 'lucide-react';

interface CorrectionBannerProps {
  remarks?: string | null;
}

export function CorrectionBanner({ remarks }: CorrectionBannerProps) {
  if (!remarks) return null;

  return (
    <div
      role="alert"
      className="mx-5 mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/45 bg-amber-500/12 px-4 py-3 text-xs text-amber-200"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-400" />
      <div className="min-w-0">
        <p className="font-semibold text-amber-300">HR Correction Requested</p>
        <p className="mt-0.5 leading-relaxed text-amber-100/90">{remarks}</p>
      </div>
    </div>
  );
}
