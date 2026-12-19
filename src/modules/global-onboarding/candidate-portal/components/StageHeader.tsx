import {
  Award,
  Briefcase,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  FileText,
  GraduationCap,
  Layers,
  PenTool,
  PlayCircle,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';

import type { GobPortalStageDetail } from '../../types/runtime.types';

interface StageHeaderProps {
  stage: GobPortalStageDetail;
  description?: string | null;
}

export function resolveStageIcon(iconKey?: string | null, stageType?: string | null) {
  const key = (iconKey || stageType || '').toLowerCase();
  if (key.includes('user') || key.includes('reg') || key.includes('profile')) return UserCheck;
  if (key.includes('doc') || key.includes('id') || key.includes('passport')) return FileText;
  if (key.includes('edu') || key.includes('grad')) return GraduationCap;
  if (key.includes('emp') || key.includes('work') || key.includes('brief')) return Briefcase;
  if (key.includes('shield') || key.includes('comp') || key.includes('verify') || key.includes('bgv'))
    return ShieldCheck;
  if (key.includes('play') || key.includes('video') || key.includes('induct')) return PlayCircle;
  if (key.includes('sign') || key.includes('pen')) return PenTool;
  if (key.includes('photo') || key.includes('cam')) return Camera;
  if (key.includes('check') || key.includes('final') || key.includes('review')) return ClipboardCheck;
  if (key.includes('offer') || key.includes('accept')) return FileCheck2;
  if (key.includes('award') || key.includes('quiz')) return Award;
  return Layers;
}

export function StageHeader({ stage, description }: StageHeaderProps) {
  const Icon = resolveStageIcon(stage.iconKey, stage.stageType);

  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--gob-border)] px-5 py-4">
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-[var(--gob-border-gold)] bg-gradient-to-br from-[#d4af37]/25 to-[#d4af37]/5 text-[var(--gob-gold-light)]">
          <Icon className="size-5" />
        </div>
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold text-[var(--gob-text-primary)] sm:text-lg">
            {stage.stageName}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--gob-text-secondary)]">
            {description ||
              stage.instructionsBefore ||
              stage.instructionsDuring ||
              'Complete the required information and submit this stage.'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span
          className={
            stage.isMandatory
              ? 'inline-flex items-center gap-1 rounded-full border border-[var(--gob-border-gold)] bg-[var(--gob-gold-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--gob-gold-light)]'
              : 'inline-flex items-center gap-1 rounded-full border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-3 py-1 text-[11px] font-medium text-[var(--gob-text-secondary)]'
          }
        >
          <CheckCircle2 className="size-3" />
          {stage.isMandatory ? 'Required' : 'Optional'}
        </span>
      </div>
    </div>
  );
}
