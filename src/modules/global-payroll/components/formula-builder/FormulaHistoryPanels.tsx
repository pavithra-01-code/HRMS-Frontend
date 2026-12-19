import { useMemo, useState } from 'react';
import { History, NotebookPen } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { GlobalPayrollFormulaDetail } from '@/services/hrms/globalPayroll';
import { cn } from '@/utils/cn';

type Props = {
  detail: GlobalPayrollFormulaDetail | null | undefined;
};

function formatDate(value?: string | null) {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleString();
  } catch {
    return value;
  }
}

export function FormulaVersionHistoryPanel({ detail }: Props) {
  const versions = detail?.versions ?? [];
  const [leftId, setLeftId] = useState<string>('');
  const [rightId, setRightId] = useState<string>('');

  const left = useMemo(
    () => versions.find((v) => v.id === leftId) ?? versions[0] ?? null,
    [versions, leftId],
  );
  const right = useMemo(
    () =>
      versions.find((v) => v.id === rightId) ??
      versions.find((v) => v.id !== left?.id) ??
      versions[1] ??
      null,
    [versions, rightId, left?.id],
  );

  if (!detail || versions.length === 0) {
    return (
      <div className="rounded-md border bg-muted/20 px-2 py-2 text-[11px] text-muted-foreground">
        Save the formula to see version history.
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-md border bg-muted/10 p-2">
      <p className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
        <History className="h-3 w-3" />
        Version history
      </p>
      <ul className="max-h-28 space-y-1 overflow-y-auto">
        {versions.map((v) => (
          <li
            key={v.id}
            className={cn(
              'rounded border px-2 py-1 text-[11px]',
              detail.currentVersionId === v.id ? 'border-primary/40 bg-primary/5' : 'border-border',
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono font-semibold">{v.versionLabel}</span>
              <Badge variant="outline" className="text-[10px]">
                {v.status}
              </Badge>
            </div>
            <p className="mt-0.5 text-muted-foreground">
              Eff {v.effectiveFrom?.slice(0, 10) ?? '—'} → {v.effectiveTo?.slice(0, 10) ?? '—'}
              {v.publishedDate ? ` · published ${formatDate(v.publishedDate)}` : ''}
            </p>
            {v.expressionPreview ? (
              <p className="mt-0.5 truncate font-mono text-[10px] text-foreground/80">
                {v.expressionPreview}
              </p>
            ) : null}
          </li>
        ))}
      </ul>

      {versions.length >= 2 ? (
        <div className="space-y-2 border-t pt-2">
          <p className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
            Compare versions
          </p>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-[10px] text-muted-foreground">Left</Label>
              <Select
                value={left?.id ?? ''}
                onValueChange={setLeftId}
              >
                <SelectTrigger className="h-7 text-[11px]">
                  <SelectValue placeholder="Version" />
                </SelectTrigger>
                <SelectContent>
                  {versions.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.versionLabel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] text-muted-foreground">Right</Label>
              <Select value={right?.id ?? ''} onValueChange={setRightId}>
                <SelectTrigger className="h-7 text-[11px]">
                  <SelectValue placeholder="Version" />
                </SelectTrigger>
                <SelectContent>
                  {versions.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.versionLabel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <pre className="max-h-24 overflow-auto rounded border bg-slate-950 p-2 font-mono text-[10px] text-primary-foreground/90">
              {left?.expressionPreview || left?.astJson || '—'}
            </pre>
            <pre className="max-h-24 overflow-auto rounded border bg-slate-950 p-2 font-mono text-[10px] text-primary-foreground/90">
              {right?.expressionPreview || right?.astJson || '—'}
            </pre>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function FormulaAuditHistoryPanel({ detail }: Props) {
  const notes = detail?.currentVersion?.notes;
  const activities = detail?.activities ?? [];
  const tests = detail?.testCases ?? [];

  if (!detail) {
    return (
      <div className="rounded-md border bg-muted/20 px-2 py-2 text-[11px] text-muted-foreground">
        Save the formula to see audit history.
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-md border bg-muted/10 p-2">
      <p className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
        <NotebookPen className="h-3 w-3" />
        Audit history
      </p>

      <div>
        <p className="text-[10px] font-semibold text-muted-foreground uppercase">Notes</p>
        <p className="mt-0.5 text-[11px] text-foreground/90">{notes?.trim() || 'No notes.'}</p>
      </div>

      <div>
        <p className="mb-1 text-[10px] font-semibold text-muted-foreground uppercase">Activities</p>
        {activities.length === 0 ? (
          <p className="text-[11px] text-muted-foreground">No activities yet.</p>
        ) : (
          <ul className="max-h-28 space-y-1 overflow-y-auto">
            {activities.map((a) => (
              <li key={a.id} className="rounded border px-2 py-1 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{a.action}</span>
                  <span className="text-[10px] text-muted-foreground">{formatDate(a.createdDate)}</span>
                </div>
                <p className="text-muted-foreground">{a.summary}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <p className="mb-1 text-[10px] font-semibold text-muted-foreground uppercase">
          Previous test runs
        </p>
        {tests.length === 0 ? (
          <p className="text-[11px] text-muted-foreground">No saved sandbox test runs yet.</p>
        ) : (
          <ul className="max-h-28 space-y-1 overflow-y-auto">
            {tests.map((t) => (
              <li key={t.id} className="rounded border px-2 py-1 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{t.name}</span>
                  <Badge
                    variant="outline"
                    className={cn(
                      'text-[10px]',
                      t.lastPassed === true && 'border-emerald-500/40 text-emerald-700',
                      t.lastPassed === false && 'border-destructive/40 text-destructive',
                    )}
                  >
                    {t.lastPassed == null ? '—' : t.lastPassed ? 'Pass' : 'Fail'}
                  </Badge>
                </div>
                <p className="text-muted-foreground">
                  Expected {t.expectedResult}
                  {t.lastActualResult != null ? ` · actual ${t.lastActualResult}` : ''}
                  {t.lastRunDate ? ` · ${formatDate(t.lastRunDate)}` : ''}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
