import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';

import { PageNotice } from '@/components/feedback/PageNotice';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  globalTaxApi,
  globalTaxKeys,
  type RuleSetVersion,
  type TaxBracket,
} from '@/services/hrms/globalTax';
import { notify } from '@/services/notification/toast.service';

import { blankBracket, validateTaxBrackets } from '../../utils/globalTaxBrackets';

type Props = {
  open: boolean;
  versionId: string | null;
  onClose: () => void;
  onChanged: () => void;
};

export function GlobalTaxRuleDrawer({ open, versionId, onClose, onChanged }: Props) {
  const queryClient = useQueryClient();
  const version = useQuery({
    queryKey: globalTaxKeys.version(versionId ?? ''),
    queryFn: () => globalTaxApi.version(versionId!),
    enabled: open && Boolean(versionId),
  });

  const [brackets, setBrackets] = useState<TaxBracket[]>([]);
  const [notes, setNotes] = useState('');
  const [sandboxIncome, setSandboxIncome] = useState('500000');
  const [sandboxTrace, setSandboxTrace] = useState<string[]>([]);
  const [validationMsgs, setValidationMsgs] = useState<string[]>([]);

  useEffect(() => {
    if (version.data) {
      setBrackets(
        version.data.brackets.length
          ? version.data.brackets
          : [blankBracket(1), blankBracket(2)],
      );
      setNotes(version.data.notes ?? '');
      setValidationMsgs([]);
      setSandboxTrace([]);
    }
  }, [version.data]);

  const editable = Boolean(
    version.data && !version.data.isImmutable && (version.data.approvalStatus === 'Draft' || version.data.approvalStatus === 'Rejected'),
  );

  const clientErrors = useMemo(() => validateTaxBrackets(brackets), [brackets]);

  const saveBrackets = useMutation({
    mutationFn: () => globalTaxApi.replaceBrackets(versionId!, brackets),
    onSuccess: async () => {
      notify.success('Brackets saved');
      await queryClient.invalidateQueries({ queryKey: globalTaxKeys.version(versionId!) });
      onChanged();
    },
    onError: (error) => notify.error(error, 'Could not save brackets'),
  });

  const runAction = useMutation({
    mutationFn: async (action: 'validate' | 'submit' | 'approve' | 'reject' | 'activate' | 'clone') => {
      if (!versionId) throw new Error('No version selected');
      if (action === 'validate') return globalTaxApi.validateVersion(versionId);
      if (action === 'submit') return globalTaxApi.submit(versionId, notes);
      if (action === 'approve') return globalTaxApi.approve(versionId, notes);
      if (action === 'reject') return globalTaxApi.reject(versionId, notes);
      if (action === 'activate') return globalTaxApi.activate(versionId, notes);
      return globalTaxApi.cloneVersion(versionId);
    },
    onSuccess: async (result, action) => {
      if (action === 'validate') {
        const msgs = result as string[];
        setValidationMsgs(msgs);
        if (msgs.length === 0) notify.success('Validation passed');
        else notify.error(msgs.join(' '), 'Validation failed');
        return;
      }
      notify.success(`${action} completed`);
      await queryClient.invalidateQueries({ queryKey: globalTaxKeys.all });
      onChanged();
      if (action === 'clone' && result && typeof result === 'object' && 'publicId' in result) {
        // stay open on cloned version via parent refresh — caller can reselect
      }
    },
    onError: (error) => notify.error(error, getErrorMessage(error) || 'Action failed'),
  });

  const sandbox = useMutation({
    mutationFn: () =>
      globalTaxApi.configSandbox({
        ruleSetVersionPublicId: versionId,
        draftBrackets: brackets,
        currencyCode: version.data?.currencyCode ?? 'INR',
        components: [
          {
            componentCode: 'SANDBOX_TAXABLE',
            amount: Number(sandboxIncome) || 0,
            treatmentCode: 'Taxable',
          },
        ],
      }),
    onSuccess: (data) => {
      setSandboxTrace([
        ...(data.validationErrors?.length
          ? data.validationErrors.map((row) => `Error: ${row}`)
          : []),
        `Taxable ${data.taxableBase} → tax ${data.annualTax} ${data.currencyCode}`,
        ...(data.trace ?? []),
      ]);
      if (data.validationErrors?.length) notify.error(data.validationErrors.join(' '), 'Sandbox validation failed');
      else notify.success('Sandbox calculated (draft brackets only)');
    },
    onError: (error) => notify.error(error, 'Sandbox failed'),
  });

  const data = version.data as RuleSetVersion | undefined;

  return (
    <Sheet open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-3xl">
        <SheetHeader>
          <SheetTitle>
            RuleSet version {data?.revisionCode ?? '…'}
            {data ? ` · ${data.approvalStatus}` : ''}
          </SheetTitle>
        </SheetHeader>
        <SheetBody className="space-y-5">
          {version.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : null}
          {version.isError ? (
            <PageNotice tone="warning">Could not load version. Confirm additive schema is applied.</PageNotice>
          ) : null}
          {data ? (
            <>
              <PageNotice tone="info">
                Configuration workspace only. Activation does not change CompanyTaxRoute or live India TDS V1 payroll.
              </PageNotice>
              <dl className="grid gap-2 text-sm sm:grid-cols-2">
                <div><dt className="text-muted-foreground">Period</dt><dd>{data.periodCode ?? '—'}</dd></div>
                <div><dt className="text-muted-foreground">Framework</dt><dd>{data.frameworkLabel ?? '—'}</dd></div>
                <div><dt className="text-muted-foreground">Jurisdiction</dt><dd>{data.jurisdictionCode ?? '—'}</dd></div>
                <div><dt className="text-muted-foreground">Currency</dt><dd>{data.currencyCode}</dd></div>
                <div className="sm:col-span-2"><dt className="text-muted-foreground">Source</dt><dd className="break-all">{data.sourceUrl ?? '—'}</dd></div>
                <div className="sm:col-span-2"><dt className="text-muted-foreground">Legal reference</dt><dd>{data.legalReference ?? '—'}</dd></div>
              </dl>

              <section className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-medium">Tax brackets</h3>
                  {editable ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setBrackets((rows) => [...rows, blankBracket(rows.length + 1)])}
                    >
                      Add band
                    </Button>
                  ) : null}
                </div>
                {!editable ? (
                  <p className="text-xs text-muted-foreground">Immutable — clone to create a new draft revision.</p>
                ) : null}
                <div className="space-y-2">
                  {brackets.map((row, index) => (
                    <div key={row.publicId ?? index} className="grid grid-cols-4 gap-2">
                      <div>
                        <Label className="text-xs">From</Label>
                        <Input
                          type="number"
                          disabled={!editable}
                          value={row.fromInclusive}
                          onChange={(event) => {
                            const value = Number(event.target.value);
                            setBrackets((rows) =>
                              rows.map((item, i) => (i === index ? { ...item, fromInclusive: value } : item)),
                            );
                          }}
                        />
                      </div>
                      <div>
                        <Label className="text-xs">To (blank = ∞)</Label>
                        <Input
                          type="number"
                          disabled={!editable}
                          value={row.toInclusive ?? ''}
                          onChange={(event) => {
                            const raw = event.target.value;
                            const value = raw === '' ? null : Number(raw);
                            setBrackets((rows) =>
                              rows.map((item, i) => (i === index ? { ...item, toInclusive: value } : item)),
                            );
                          }}
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Rate %</Label>
                        <Input
                          type="number"
                          disabled={!editable}
                          value={row.ratePercent}
                          onChange={(event) => {
                            const value = Number(event.target.value);
                            setBrackets((rows) =>
                              rows.map((item, i) => (i === index ? { ...item, ratePercent: value } : item)),
                            );
                          }}
                        />
                      </div>
                      <div className="flex items-end">
                        {editable ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setBrackets((rows) => rows.filter((_, i) => i !== index))}
                          >
                            Remove
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
                {clientErrors.length ? (
                  <ul className="list-disc pl-5 text-sm text-destructive">
                    {clientErrors.map((msg) => (
                      <li key={msg}>{msg}</li>
                    ))}
                  </ul>
                ) : null}
                {editable ? (
                  <Button
                    type="button"
                    disabled={saveBrackets.isPending || clientErrors.length > 0}
                    onClick={() => saveBrackets.mutate()}
                  >
                    Save brackets
                  </Button>
                ) : null}
              </section>

              <section className="space-y-2">
                <Label>Workflow notes</Label>
                <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} />
              </section>

              <section className="space-y-2 rounded-lg border p-3">
                <h3 className="font-medium">Validation sandbox</h3>
                <p className="text-xs text-muted-foreground">Uses draft bracket rows only. Never posts payroll.</p>
                <div className="flex flex-wrap items-end gap-2">
                  <div>
                    <Label className="text-xs">Taxable income sample</Label>
                    <Input value={sandboxIncome} onChange={(event) => setSandboxIncome(event.target.value)} />
                  </div>
                  <Button type="button" variant="secondary" disabled={sandbox.isPending} onClick={() => sandbox.mutate()}>
                    Run sandbox
                  </Button>
                </div>
                {sandboxTrace.length ? (
                  <ul className="max-h-40 overflow-auto rounded bg-muted/40 p-2 font-mono text-xs">
                    {sandboxTrace.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                ) : null}
              </section>

              {validationMsgs.length ? (
                <PageNotice tone="warning">
                  <ul className="list-disc pl-4">
                    {validationMsgs.map((msg) => (
                      <li key={msg}>{msg}</li>
                    ))}
                  </ul>
                </PageNotice>
              ) : null}
            </>
          ) : null}
        </SheetBody>
        <SheetFooter className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => runAction.mutate('validate')} disabled={!versionId || runAction.isPending}>
            Validate
          </Button>
          <Button type="button" onClick={() => runAction.mutate('submit')} disabled={!versionId || runAction.isPending || !editable}>
            Submit
          </Button>
          <Button type="button" variant="secondary" onClick={() => {
            if (!window.confirm('Approve this RuleSet version? Maker-checker: you must not be the submitter.')) return;
            runAction.mutate('approve');
          }} disabled={!versionId || runAction.isPending}>
            Approve
          </Button>
          <Button type="button" variant="outline" onClick={() => runAction.mutate('reject')} disabled={!versionId || runAction.isPending}>
            Reject
          </Button>
          <Button type="button" onClick={() => {
            if (!window.confirm('Activate this approved RuleSet for the V2 configuration catalog? Live payroll route stays IndiaTdsV1.')) return;
            runAction.mutate('activate');
          }} disabled={!versionId || runAction.isPending}>
            Activate
          </Button>
          <Button type="button" variant="ghost" onClick={() => runAction.mutate('clone')} disabled={!versionId || runAction.isPending}>
            Clone new version
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
