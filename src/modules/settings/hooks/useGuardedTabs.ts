import { useEffect, useState } from 'react';

import { useUnsavedChangesGuard } from '@/hooks/forms/useUnsavedChangesGuard';

/**
 * Tabs whose panels hold settings forms: switching tabs or leaving the page with unsaved
 * changes asks first. The active form reports its dirty state through `setDirty`.
 */
export function useGuardedTabs<const TTab extends string>(tabs: readonly TTab[], initial: TTab) {
  const [tab, setTab] = useState<TTab>(initial);
  const [dirty, setDirty] = useState(false);
  const [pendingTab, setPendingTab] = useState<TTab | null>(null);
  const blocker = useUnsavedChangesGuard(dirty);

  const requestTab = (value: string) => {
    const next = tabs.find((item) => item === value);
    if (!next || next === tab) return;
    if (dirty) setPendingTab(next);
    else setTab(next);
  };

  const confirmSwitch = () => {
    if (pendingTab) {
      setDirty(false);
      setTab(pendingTab);
    }
    setPendingTab(null);
  };

  return {
    tab,
    requestTab,
    dirty,
    setDirty,
    pendingTab,
    cancelSwitch: () => setPendingTab(null),
    confirmSwitch,
    blocker,
  };
}

export type GuardedTabs = ReturnType<typeof useGuardedTabs>;

/** Keeps the page's dirty flag in step with a settings form, and clears it on unmount. */
export function useReportDirty(isDirty: boolean, onDirtyChange: (dirty: boolean) => void) {
  useEffect(() => {
    onDirtyChange(isDirty);
  }, [isDirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);
}
