import { Badge } from '@/components/ui/badge';
import { cn } from '@/utils/cn';

export type StatusTone =
  'neutral' | 'success' | 'warning' | 'info' | 'danger' | 'primary' | 'violet';

const TONE_CLASSES: Record<StatusTone, string> = {
  neutral: 'bg-muted text-muted-foreground',
  success: 'bg-success/12 text-success',
  warning: 'bg-warning/15 text-warning',
  info: 'bg-info/12 text-info',
  danger: 'bg-destructive/12 text-destructive',
  primary: 'bg-primary/12 text-primary',
  violet: 'bg-violet/12 text-violet',
};

interface StatusBadgeProps {
  label: string;
  tone?: StatusTone;
  /** Leading dot in the tone colour; on by default. */
  dot?: boolean;
  className?: string;
}

/** Business-neutral: modules map their statuses to a tone; colours come from theme tokens. */
export function StatusBadge({ label, tone = 'neutral', dot = true, className }: StatusBadgeProps) {
  return (
    <Badge
      key={label}
      variant="outline"
      title={label}
      data-slot="status-badge"
      data-tone={tone}
      className={cn('h-6 gap-1.5 border-transparent px-2.5 text-xs', TONE_CLASSES[tone], className)}
    >
      {dot && (
        <span
          data-slot="status-dot"
          className="size-1.5 shrink-0 rounded-full bg-current"
          aria-hidden
        />
      )}
      <span className="truncate">{label}</span>
    </Badge>
  );
}
