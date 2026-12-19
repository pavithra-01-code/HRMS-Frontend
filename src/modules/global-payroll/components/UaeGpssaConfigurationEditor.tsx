import { useState } from 'react';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
  computeGpssaPreview,
  type UaeGpssaConfig,
  type UaeGpssaSchemeConfig,
  type UaeGpssaSchemeKey,
} from '../utils/uaeGpssaConfig';

interface UaeGpssaConfigurationEditorProps {
  value: UaeGpssaConfig;
  onChange: (next: UaeGpssaConfig) => void;
}

export function UaeGpssaConfigurationEditor({
  value,
  onChange,
}: UaeGpssaConfigurationEditorProps) {
  const [selectedTab, setSelectedTab] = useState<UaeGpssaSchemeKey>(value.activeScheme);
  const [previewSalary, setPreviewSalary] = useState<string>('80000');

  const scheme = value.schemes[selectedTab];
  const sampleSalaryNum = Number(previewSalary) || 0;
  const oldPreview = computeGpssaPreview(value.schemes.OLD_LAW_7_1999, sampleSalaryNum);
  const newPreview = computeGpssaPreview(value.schemes.NEW_LAW_57_2023, sampleSalaryNum);

  function updateScheme(patch: Partial<UaeGpssaSchemeConfig>) {
    onChange({
      ...value,
      schemes: {
        ...value.schemes,
        [selectedTab]: {
          ...value.schemes[selectedTab],
          ...patch,
        },
      },
    });
  }

  function parseOptionalNumber(raw: string): number | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  }

  return (
    <div className="space-y-4 rounded-lg border bg-muted/15 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold">
            UAE GPSSA Scheme Configuration (Old Law 7/1999 &amp; New Law 57/2023)
          </h4>
          <p className="text-xs text-muted-foreground">
            Configure rates, contribution salary limits, effective dates, and government support
            independently per scheme. Formula Builder reads these values dynamically.
          </p>
        </div>
      </div>

      {/* Scheme Selector Tabs */}
      <div className="grid grid-cols-2 gap-2 rounded-md border bg-background p-1">
        <button
          type="button"
          onClick={() => setSelectedTab('OLD_LAW_7_1999')}
          className={`rounded px-3 py-1.5 text-left text-xs font-medium transition ${
            selectedTab === 'OLD_LAW_7_1999'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Old Scheme — Federal Law No. 7 of 1999
        </button>
        <button
          type="button"
          onClick={() => setSelectedTab('NEW_LAW_57_2023')}
          className={`rounded px-3 py-1.5 text-left text-xs font-medium transition ${
            selectedTab === 'NEW_LAW_57_2023'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          New Scheme — Federal Decree-Law No. 57 of 2023
        </button>
      </div>

      {/* Scheme-Specific Editable Fields */}
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="space-y-1 text-xs">
          <span className="font-medium text-muted-foreground">Employee Contribution Rate (%)</span>
          <Input
            type="number"
            step="0.1"
            className="h-8 font-mono text-xs"
            value={scheme.employeeRate ?? ''}
            onChange={(e) => updateScheme({ employeeRate: parseOptionalNumber(e.target.value) })}
            placeholder={selectedTab === 'OLD_LAW_7_1999' ? '5' : '11'}
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium text-muted-foreground">Employer Contribution Rate (%)</span>
          <Input
            type="number"
            step="0.1"
            className="h-8 font-mono text-xs"
            value={scheme.employerRate ?? ''}
            onChange={(e) => updateScheme({ employerRate: parseOptionalNumber(e.target.value) })}
            placeholder={selectedTab === 'OLD_LAW_7_1999' ? '12.5' : '15'}
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium text-muted-foreground">Government Support Rate (%)</span>
          <Input
            type="number"
            step="0.1"
            className="h-8 font-mono text-xs"
            value={scheme.governmentSupportRate ?? ''}
            onChange={(e) =>
              updateScheme({ governmentSupportRate: parseOptionalNumber(e.target.value) })
            }
            placeholder="2.5"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-muted-foreground">
            Minimum Contribution Salary (AED)
          </span>
          <Input
            type="number"
            className="h-8 font-mono text-xs"
            value={scheme.minContributionSalary ?? ''}
            onChange={(e) =>
              updateScheme({ minContributionSalary: parseOptionalNumber(e.target.value) })
            }
            placeholder={selectedTab === 'NEW_LAW_57_2023' ? '3000' : 'Optional'}
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium text-muted-foreground">
            Maximum Contribution Salary (AED)
          </span>
          <Input
            type="number"
            className="h-8 font-mono text-xs"
            value={scheme.maxContributionSalary ?? ''}
            onChange={(e) =>
              updateScheme({ maxContributionSalary: parseOptionalNumber(e.target.value) })
            }
            placeholder={selectedTab === 'OLD_LAW_7_1999' ? '50000' : '70000'}
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium text-muted-foreground">
            Gov. Support Eligibility Threshold (AED)
          </span>
          <Input
            type="number"
            className="h-8 font-mono text-xs"
            value={scheme.governmentSupportMaxSalary ?? ''}
            onChange={(e) =>
              updateScheme({ governmentSupportMaxSalary: parseOptionalNumber(e.target.value) })
            }
            placeholder={selectedTab === 'NEW_LAW_57_2023' ? '20000' : 'Blank = no cap'}
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-muted-foreground">Scheme Effective From</span>
          <Input
            type="date"
            className="h-8 text-xs"
            value={scheme.effectiveFrom}
            onChange={(e) => updateScheme({ effectiveFrom: e.target.value })}
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium text-muted-foreground">Scheme Effective To</span>
          <Input
            type="date"
            className="h-8 text-xs"
            value={scheme.effectiveTo}
            onChange={(e) => updateScheme({ effectiveTo: e.target.value })}
          />
        </label>
        <div className="flex flex-col justify-end gap-2 pb-1 text-xs">
          <label className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Gov. support enabled</span>
            <Switch
              checked={scheme.governmentSupportEnabled}
              onCheckedChange={(checked) => updateScheme({ governmentSupportEnabled: checked })}
            />
          </label>
          <label className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Private-sector applicable</span>
            <Switch
              checked={scheme.privateSectorApplicable}
              onCheckedChange={(checked) => updateScheme({ privateSectorApplicable: checked })}
            />
          </label>
        </div>
      </div>

      {/* Shared Governance, Eligibility & Verification */}
      <div className="grid gap-3 border-t pt-3 sm:grid-cols-2">
        <div className="space-y-1 text-xs">
          <span className="font-medium text-muted-foreground">Default Active Scheme</span>
          <Select
            value={value.activeScheme}
            onValueChange={(v) => onChange({ ...value, activeScheme: v as UaeGpssaSchemeKey })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="NEW_LAW_57_2023">New Scheme (Law No. 57 of 2023)</SelectItem>
              <SelectItem value="OLD_LAW_7_1999">Old Scheme (Law No. 7 of 1999)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1 text-xs">
          <span className="font-medium text-muted-foreground">Contribution Salary Basis</span>
          <Select
            value={value.contributionSalaryBasis}
            onValueChange={(v) => onChange({ ...value, contributionSalaryBasis: v })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PensionableSalary">Pensionable Salary (Basic + Fixed Allowances)</SelectItem>
              <SelectItem value="GrossSalary">Monthly Gross Salary</SelectItem>
              <SelectItem value="BasicPlusHousing">Basic + Housing</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <label className="space-y-1 text-xs sm:col-span-2">
          <span className="font-medium text-muted-foreground">Legal Reference</span>
          <Input
            className="h-8 text-xs"
            value={value.legalReference}
            onChange={(e) => onChange({ ...value, legalReference: e.target.value })}
            placeholder="Federal Law No. 7 of 1999 & Federal Decree-Law No. 57 of 2023 (GPSSA)"
          />
        </label>

        <div className="flex items-center justify-between gap-2 rounded-md border bg-background px-3 py-2 text-xs">
          <span className="font-medium">Verified against official GPSSA source</span>
          <Switch
            checked={value.verified}
            onCheckedChange={(checked) =>
              onChange({
                ...value,
                verified: checked,
                verificationDate: checked && !value.verificationDate
                  ? new Date().toISOString().slice(0, 10)
                  : value.verificationDate,
              })
            }
          />
        </div>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-muted-foreground">Verification Date</span>
          <Input
            type="date"
            className="h-8 text-xs"
            value={value.verificationDate}
            onChange={(e) => onChange({ ...value, verificationDate: e.target.value })}
          />
        </label>
      </div>

      {/* Live Side-by-Side Comparison Preview */}
      <div className="space-y-2 rounded-md border bg-background p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold">Live Old vs. New Scheme Preview</span>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground">Sample Eligible Salary (AED):</span>
            <Input
              type="number"
              className="h-7 w-28 font-mono text-xs"
              value={previewSalary}
              onChange={(e) => setPreviewSalary(e.target.value)}
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="py-1 pr-3 font-medium">Result (AED)</th>
                <th className="py-1 pr-3 text-right font-medium">Old Scheme (7/1999)</th>
                <th className="py-1 text-right font-medium">New Scheme (57/2023)</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              <tr className="border-b">
                <td className="py-1 pr-3 font-sans">Contribution Salary</td>
                <td className="py-1 pr-3 text-right">{oldPreview.contributionSalary.toLocaleString()}</td>
                <td className="py-1 text-right">{newPreview.contributionSalary.toLocaleString()}</td>
              </tr>
              <tr className="border-b">
                <td className="py-1 pr-3 font-sans">Employee Contribution</td>
                <td className="py-1 pr-3 text-right">{oldPreview.employeeContribution.toLocaleString()}</td>
                <td className="py-1 text-right">{newPreview.employeeContribution.toLocaleString()}</td>
              </tr>
              <tr className="border-b">
                <td className="py-1 pr-3 font-sans">Employer Contribution</td>
                <td className="py-1 pr-3 text-right">{oldPreview.employerContribution.toLocaleString()}</td>
                <td className="py-1 text-right">{newPreview.employerContribution.toLocaleString()}</td>
              </tr>
              <tr>
                <td className="py-1 pr-3 font-sans">Government Support (Separate)</td>
                <td className="py-1 pr-3 text-right">{oldPreview.governmentSupport.toLocaleString()}</td>
                <td className="py-1 text-right">{newPreview.governmentSupport.toLocaleString()}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
