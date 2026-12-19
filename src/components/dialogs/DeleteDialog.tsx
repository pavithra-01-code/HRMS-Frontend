import { ConfirmDialog, type ConfirmDialogProps } from './ConfirmDialog';

interface DeleteDialogProps extends Omit<
  ConfirmDialogProps,
  'title' | 'description' | 'destructive' | 'confirmLabel'
> {
  /** e.g. "employee" */
  entityLabel: string;
  /** e.g. the employee's name */
  entityName?: string;
}

export function DeleteDialog({ entityLabel, entityName, ...props }: DeleteDialogProps) {
  return (
    <ConfirmDialog
      {...props}
      destructive
      title={`Delete ${entityLabel}?`}
      confirmLabel="Delete"
      description={
        <>
          {entityName ? <strong>{entityName}</strong> : `This ${entityLabel}`} will be permanently
          deleted. This action cannot be undone.
        </>
      }
    />
  );
}
