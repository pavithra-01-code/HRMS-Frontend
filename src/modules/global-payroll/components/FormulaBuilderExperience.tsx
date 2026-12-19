import { useCallback, useState } from 'react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Label } from '@/components/ui/label';
import { cn } from '@/utils/cn';

import {
  FormulaBuilderWorkspace,
  type FormulaBuilderSessionState,
} from './FormulaBuilderWorkspace';
import {
  GuidedUaeStatutoryFormulaWorkspace,
  type GuidedWorkspaceState,
} from './guided-statutory/GuidedUaeStatutoryFormulaWorkspace';

type Experience = 'guided' | 'legacy';

type Props = {
  countryCode: string;
  currencyCode: string;
  initialComponentCode?: string | null;
  initialStatutoryRuleCode?: string | null;
};

export function FormulaBuilderExperience({
  countryCode,
  currencyCode,
  initialComponentCode = null,
  initialStatutoryRuleCode = null,
}: Props) {
  const [experience, setExperience] = useState<Experience>(() =>
    initialComponentCode && !initialStatutoryRuleCode ? 'legacy' : 'guided',
  );
  const [pendingExperience, setPendingExperience] = useState<Experience | null>(null);
  const [legacySession, setLegacySession] = useState<FormulaBuilderSessionState | null>(null);
  const [guidedState, setGuidedState] = useState<GuidedWorkspaceState | null>(null);

  const onLegacySession = useCallback((state: FormulaBuilderSessionState) => {
    setLegacySession(state);
  }, []);
  const onGuidedState = useCallback((state: GuidedWorkspaceState) => {
    setGuidedState(state);
  }, []);

  function requestExperience(next: Experience) {
    if (next === experience) return;
    const dirty = experience === 'legacy' ? Boolean(legacySession?.dirty) : Boolean(guidedState?.dirty);
    if (dirty) {
      setPendingExperience(next);
      return;
    }
    setExperience(next);
  }

  function confirmExperienceSwitch() {
    if (!pendingExperience) return;
    setLegacySession((current) => (current ? { ...current, dirty: false } : current));
    setGuidedState((current) => (current ? { ...current, dirty: false } : current));
    setExperience(pendingExperience);
    setPendingExperience(null);
  }

  const statutoryCode = guidedState?.statutoryRuleCode || initialStatutoryRuleCode;
  const formulaId = guidedState?.formulaId ?? null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
          Formula Builder Experience
        </Label>
        <div
          data-testid="formula-experience-toggle"
          className="inline-flex h-8 items-center rounded-md border bg-muted/40 p-0.5 text-xs"
        >
          <button
            type="button"
            className={cn(
              'rounded px-2.5 py-1',
              experience === 'guided' ? 'bg-background font-medium shadow-sm' : 'text-muted-foreground',
            )}
            onClick={() => requestExperience('guided')}
          >
            Guided Workspace
          </button>
          <button
            type="button"
            className={cn(
              'rounded px-2.5 py-1',
              experience === 'legacy' ? 'bg-background font-medium shadow-sm' : 'text-muted-foreground',
            )}
            onClick={() => requestExperience('legacy')}
          >
            Legacy / Advanced Workspace
          </button>
        </div>
      </div>

      {experience === 'guided' ? (
        <GuidedUaeStatutoryFormulaWorkspace
          key={`guided-${countryCode}`}
          countryCode={countryCode}
          currencyCode={currencyCode}
          onRequestLegacy={() => requestExperience('legacy')}
          onStateChange={onGuidedState}
        />
      ) : (
        <FormulaBuilderWorkspace
          key={`legacy-${countryCode}-${currencyCode}-${initialComponentCode ?? ''}-${initialStatutoryRuleCode ?? ''}`}
          countryCode={countryCode}
          currencyCode={currencyCode}
          initialComponentCode={initialComponentCode}
          initialStatutoryRuleCode={statutoryCode}
          initialFormulaId={formulaId}
          onSessionChange={onLegacySession}
        />
      )}

      <AlertDialog open={pendingExperience != null} onOpenChange={(open) => !open && setPendingExperience(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Unsaved formula changes</AlertDialogTitle>
            <AlertDialogDescription>
              This workspace has unsaved changes. Stay here to keep them, or switch workspaces and discard those edits.
              Saved formulas and statutory rules are not deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Stay in this workspace</AlertDialogCancel>
            <AlertDialogAction onClick={confirmExperienceSwitch}>Switch and discard changes</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
