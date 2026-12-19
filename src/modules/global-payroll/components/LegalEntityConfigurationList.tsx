import {
  Calculator,
  CalendarDays,
  ChevronRight,
  FileText,
  Landmark,
  Package,
  Scale,
  Shapes,
  WalletCards,
} from 'lucide-react';
import { useNavigate } from 'react-router';

import { StatusBadge } from '@/components/common/StatusBadge';
import { cn } from '@/utils/cn';

import {
  CONFIGURATION_SECTION_META,
  type ConfigurationSectionKey,
} from '../constants/globalPayroll.constants';
import { configurationStatusLabel, configurationStatusTone } from '../utils/status';
import type { GlobalPayrollConfigurationSection } from '@/services/hrms/globalPayroll';

const ICONS: Record<ConfigurationSectionKey, typeof Package> = {
  CountryPack: Package,
  PayrollCalendar: CalendarDays,
  Components: Shapes,
  FormulaBuilder: Calculator,
  SalaryStructures: WalletCards,
  StatutoryRules: Scale,
  PayrollPolicies: Landmark,
  PayslipTemplate: FileText,
};

interface LegalEntityConfigurationListProps {
  sections: GlobalPayrollConfigurationSection[];
}

export function LegalEntityConfigurationList({ sections }: LegalEntityConfigurationListProps) {
  const navigate = useNavigate();

  return (
    <div className="space-y-1.5">
      {sections.map((section) => {
        const key = section.sectionKey as ConfigurationSectionKey;
        const meta = CONFIGURATION_SECTION_META[key];
        const Icon = ICONS[key] ?? Package;
        return (
          <button
            key={section.sectionKey}
            type="button"
            className={cn(
              'flex w-full items-center gap-2.5 rounded-xl border bg-card px-2.5 py-2 text-left transition-colors',
              'hover:border-primary/30 hover:bg-primary/5',
            )}
            onClick={() => navigate(meta?.route ?? '/global-payroll/overview')}
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-foreground">
                {section.title}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {section.description}
              </span>
            </span>
            <StatusBadge
              label={configurationStatusLabel(section.status)}
              tone={configurationStatusTone(section.status)}
              className="shrink-0"
            />
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
          </button>
        );
      })}
    </div>
  );
}
