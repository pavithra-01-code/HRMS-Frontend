import { Search } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { GlobalPayrollFormulaListItem } from '@/services/hrms/globalPayroll';
import { cn } from '@/utils/cn';

import { FORMULA_TYPES } from '../../utils/formulaAst';

type TargetFilter = 'all' | 'Component' | 'Statutory';

type Props = {
  formulas: GlobalPayrollFormulaListItem[];
  selectedId: string | null;
  search: string;
  status: string;
  formulaType: string;
  targetType: TargetFilter;
  mappedComponentCode: string;
  componentCodes: string[];
  statutoryCodes: string[];
  onSearchChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onFormulaTypeChange: (value: string) => void;
  onTargetTypeChange: (value: TargetFilter) => void;
  onMappedComponentChange: (value: string) => void;
  onSelect: (id: string) => void;
};

export function FormulaLibraryPanel({
  formulas,
  selectedId,
  search,
  status,
  formulaType,
  targetType,
  mappedComponentCode,
  componentCodes,
  statutoryCodes,
  onSearchChange,
  onStatusChange,
  onFormulaTypeChange,
  onTargetTypeChange,
  onMappedComponentChange,
  onSelect,
}: Props) {
  const statutorySet = new Set(statutoryCodes.map((c) => c.toUpperCase()));

  const filtered = formulas.filter((f) => {
    const mapped = (f.mappedComponentCode ?? '').toUpperCase();
    if (targetType === 'Component' && mapped && statutorySet.has(mapped)) return false;
    if (targetType === 'Statutory' && (!mapped || !statutorySet.has(mapped))) return false;
    if (mappedComponentCode !== 'all' && mapped !== mappedComponentCode.toUpperCase()) return false;
    return true;
  });

  const targetCodes =
    targetType === 'Statutory'
      ? statutoryCodes
      : targetType === 'Component'
        ? componentCodes
        : [...new Set([...componentCodes, ...statutoryCodes])].sort();

  return (
    <div className="space-y-2 rounded-lg border bg-card p-2">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[180px] flex-1 space-y-1">
          <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Formula library
          </Label>
          <div className="relative">
            <Search className="absolute top-2 left-2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              className="h-8 pl-7 text-xs"
              placeholder="Search code, name, target…"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
        </div>
        <div className="w-[120px] space-y-1">
          <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Status</Label>
          <Select value={status} onValueChange={onStatusChange}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="Draft">Draft</SelectItem>
              <SelectItem value="Published">Published</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="w-[140px] space-y-1">
          <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Type</Label>
          <Select value={formulaType} onValueChange={onFormulaTypeChange}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              {FORMULA_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="w-[140px] space-y-1">
          <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Target type
          </Label>
          <Select
            value={targetType}
            onValueChange={(v) => {
              onTargetTypeChange(v as TargetFilter);
              onMappedComponentChange('all');
            }}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="Component">Component</SelectItem>
              <SelectItem value="Statutory">Statutory</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="w-[160px] space-y-1">
          <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Component
          </Label>
          <Select value={mappedComponentCode} onValueChange={onMappedComponentChange}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All targets</SelectItem>
              {targetCodes.map((code) => (
                <SelectItem key={code} value={code}>
                  {code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="max-h-36 space-y-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <p className="px-1 py-2 text-xs text-muted-foreground">No formulas match these filters.</p>
        ) : (
          filtered.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => onSelect(f.id)}
              className={cn(
                'flex w-full items-center justify-between gap-2 rounded-md border px-2 py-1.5 text-left text-xs transition-colors',
                selectedId === f.id
                  ? 'border-primary bg-primary/10'
                  : 'border-transparent hover:border-border hover:bg-muted/40',
              )}
            >
              <span className="min-w-0">
                <span className="font-mono font-semibold">{f.code}</span>
                <span className="ml-2 text-muted-foreground">{f.name}</span>
                {f.mappedComponentCode ? (
                  <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground">
                    → {f.mappedComponentCode}
                    {f.expressionPreview ? ` · ${f.expressionPreview}` : ''}
                  </span>
                ) : null}
              </span>
              <Badge variant="outline" className="shrink-0 text-[10px]">
                {f.status}
              </Badge>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
