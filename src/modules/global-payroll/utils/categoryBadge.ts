import { cn } from '@/utils/cn';

/** Colored category / rule-type pills — semantic tokens follow Personalise canvas/accent. */
export function categoryBadgeClass(category?: string | null): string {
  const key = (category ?? '').replace(/\s+/g, '').toLowerCase();
  const base = 'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium';

  if (key.includes('earning') || key === 'active') {
    return cn(base, 'bg-success/12 text-success ring-1 ring-success/25');
  }
  if (key.includes('deduction') || key.includes('employee')) {
    return cn(base, 'bg-destructive/12 text-destructive ring-1 ring-destructive/25');
  }
  if (key.includes('contribution') || key.includes('employer') || key.includes('social')) {
    return cn(base, 'bg-primary/12 text-primary ring-1 ring-primary/25');
  }
  if (key.includes('benefit') || key.includes('pension')) {
    return cn(base, 'bg-primary/12 text-primary ring-1 ring-primary/25');
  }
  if (key.includes('reimburse')) {
    return cn(base, 'bg-info/12 text-info ring-1 ring-info/25');
  }
  if (key.includes('adjust')) {
    return cn(base, 'bg-warning/15 text-warning ring-1 ring-warning/30');
  }
  if (key.includes('statutory') || key.includes('tax') || key.includes('insurance')) {
    return cn(base, 'bg-warning/15 text-warning ring-1 ring-warning/30');
  }
  if (key.includes('leave') || key.includes('attendance')) {
    return cn(base, 'bg-info/12 text-info ring-1 ring-info/25');
  }
  if (key.includes('payroll') || key.includes('cycle') || key.includes('general')) {
    return cn(base, 'bg-primary/12 text-primary ring-1 ring-primary/30');
  }
  if (key.includes('draft')) {
    return cn(base, 'bg-warning/15 text-warning ring-1 ring-warning/30');
  }
  return cn(base, 'bg-muted text-muted-foreground ring-1 ring-border/80');
}
