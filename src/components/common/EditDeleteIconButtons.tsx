import { Copy, Eye, Pencil, Trash2 } from 'lucide-react';
import type { ComponentProps } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';

type IconButtonProps = Omit<ComponentProps<typeof Button>, 'children' | 'size'>;

/** Icon-only View action. */
export function ViewIconButton({ className, variant = 'outline', ...props }: IconButtonProps) {
  return (
    <Button
      type="button"
      size="icon-sm"
      variant={variant}
      title="View"
      aria-label="View"
      className={className}
      {...props}
    >
      <Eye />
    </Button>
  );
}

/** Icon-only Edit action. The click handler stays with the caller. */
export function EditIconButton({ className, variant = 'outline', ...props }: IconButtonProps) {
  return (
    <Button
      type="button"
      size="icon-sm"
      variant={variant}
      title="Edit"
      aria-label="Edit"
      className={className}
      {...props}
    >
      <Pencil />
    </Button>
  );
}

/** Icon-only Copy / duplicate action. */
export function CopyIconButton({ className, variant = 'outline', ...props }: IconButtonProps) {
  return (
    <Button
      type="button"
      size="icon-sm"
      variant={variant}
      title="Copy"
      aria-label="Copy"
      className={className}
      {...props}
    >
      <Copy />
    </Button>
  );
}

/** Icon-only Delete action. The click handler stays with the caller. */
export function DeleteIconButton({ className, variant = 'outline', ...props }: IconButtonProps) {
  return (
    <Button
      type="button"
      size="icon-sm"
      variant={variant}
      title="Delete"
      aria-label="Delete"
      className={cn('text-destructive', className)}
      {...props}
    >
      <Trash2 />
    </Button>
  );
}

type TableRowIconActionsProps = {
  onView?: () => void;
  onEdit?: () => void;
  onCopy?: () => void;
  onDelete?: () => void;
  viewDisabled?: boolean;
  editDisabled?: boolean;
  copyDisabled?: boolean;
  deleteDisabled?: boolean;
  className?: string;
};

/**
 * Uniform Actions column controls: Eye → Pencil → Copy → Trash.
 * Omit a handler to hide that button.
 */
export function TableRowIconActions({
  onView,
  onEdit,
  onCopy,
  onDelete,
  viewDisabled,
  editDisabled,
  copyDisabled,
  deleteDisabled,
  className,
}: TableRowIconActionsProps) {
  if (!onView && !onEdit && !onCopy && !onDelete) return null;
  return (
    <div
      className={cn('flex justify-end gap-2', className)}
      onClick={(event) => event.stopPropagation()}
    >
      {onView ? <ViewIconButton disabled={viewDisabled} onClick={onView} /> : null}
      {onEdit ? <EditIconButton disabled={editDisabled} onClick={onEdit} /> : null}
      {onCopy ? <CopyIconButton disabled={copyDisabled} onClick={onCopy} /> : null}
      {onDelete ? <DeleteIconButton disabled={deleteDisabled} onClick={onDelete} /> : null}
    </div>
  );
}
