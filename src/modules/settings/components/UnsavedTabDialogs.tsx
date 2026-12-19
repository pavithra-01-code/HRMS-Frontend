import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { UnsavedChangesDialog } from '@/components/dialogs/UnsavedChangesDialog';

import type { GuardedTabs } from '../hooks/useGuardedTabs';

/** Confirmations for leaving a tab or the page with unsaved settings. */
export function UnsavedTabDialogs({ guard }: { guard: GuardedTabs }) {
  return (
    <>
      <ConfirmDialog
        open={guard.pendingTab !== null}
        onOpenChange={(open) => !open && guard.cancelSwitch()}
        title="Discard unsaved changes?"
        description="You have changes on this tab that have not been saved. They will be lost if you switch tabs."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        destructive
        onConfirm={guard.confirmSwitch}
      />
      <UnsavedChangesDialog blocker={guard.blocker} />
    </>
  );
}
