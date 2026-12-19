import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Globe2 } from 'lucide-react';

import { FormulaBuilderWorkspace } from '../components/FormulaBuilderWorkspace';
import { GlobalPayrollShell } from '../components/GlobalPayrollShell';
import { useGlobalPayrollCountryPacks } from '../hooks/useGlobalPayroll';
import { countryFlagEmoji } from '../utils/status';

export default function GlobalPayrollFormulaBuilderPage() {
  const packs = useGlobalPayrollCountryPacks();
  const packList = packs.data ?? [];
  const [packId, setPackId] = useState<string>('');

  const selectedPack = useMemo(() => {
    if (packId) return packList.find((p) => p.id === packId) ?? null;
    return packList[0] ?? null;
  }, [packId, packList]);

  const countryCode = selectedPack?.countryCode ?? '';
  const currencyCode = selectedPack?.currencyCode ?? '';

  return (
    <GlobalPayrollShell
      title="Formula Builder"
      description={
        <span className="inline-flex flex-wrap items-center gap-2">
          <Badge className="gap-1 border-primary/40 bg-primary/10 text-primary hover:bg-primary/10">
            <Globe2 className="h-3.5 w-3.5" />
            Global Payroll
          </Badge>
          <span className="text-muted-foreground">
            Dynamic component formulas with sandboxed AST evaluation.
          </span>
        </span>
      }
    >
      <div className="mb-3 flex flex-wrap items-end gap-3 rounded-xl border bg-card p-3">
        <div className="min-w-[240px] flex-1 space-y-1">
          <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Country Pack
          </Label>
          <Select
            value={selectedPack?.id ?? undefined}
            onValueChange={setPackId}
            disabled={packList.length === 0}
          >
            <SelectTrigger className="h-9">
              <SelectValue placeholder={packs.isLoading ? 'Loading packs…' : 'Select country pack'} />
            </SelectTrigger>
            <SelectContent>
              {packList.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {countryFlagEmoji(p.countryCode)} {p.name} — {p.countryCode} / {p.currencyCode}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {selectedPack ? (
          <Badge variant="outline" className="h-9 px-3 text-xs">
            {countryFlagEmoji(selectedPack.countryCode)} {selectedPack.countryCode} ·{' '}
            {selectedPack.currencyCode}
          </Badge>
        ) : null}
      </div>

      <div className="rounded-xl border bg-card p-3">
        {countryCode && currencyCode ? (
          <FormulaBuilderWorkspace
            key={`${selectedPack?.id ?? 'none'}-${countryCode}-${currencyCode}`}
            countryCode={countryCode}
            currencyCode={currencyCode}
          />
        ) : (
          <p className="px-1 py-8 text-center text-sm text-muted-foreground">
            {packs.isLoading
              ? 'Loading country packs…'
              : 'Select a Country Pack to open Formula Builder with that country and currency.'}
          </p>
        )}
      </div>
    </GlobalPayrollShell>
  );
}
