import { TONE_STYLES } from '@/components/common/tones';
import { cn } from '@/utils/cn';

import { FILE_KIND_META, type FileKind } from '../constants/documents.constants';

export function FileKindIcon({ kind, className }: { kind: FileKind; className?: string }) {
  const meta = FILE_KIND_META[kind];
  const Icon = meta.icon;
  return (
    <span
      className={cn(
        'flex size-10 shrink-0 flex-col items-center justify-center rounded-lg',
        TONE_STYLES[meta.tone].soft,
        className,
      )}
    >
      <Icon className="size-4" aria-hidden />
      <span className="text-[9px] leading-3 font-bold uppercase">{meta.ext}</span>
    </span>
  );
}
