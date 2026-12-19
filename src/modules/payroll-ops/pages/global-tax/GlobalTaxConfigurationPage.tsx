import { Globe2, Layers } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Feature } from '@/components/common/Feature';
import { PageHeader } from '@/components/common/PageHeader';
import { PageNotice } from '@/components/feedback/PageNotice';
import { PageTransition } from '@/components/motion/PageTransition';
import { Badge } from '@/components/ui/badge';
import {
  CONFIGURATION_SCREENS,
  SETUP_SCREENS,
} from '@/services/hrms/globalTaxWorkspace';
import { cn } from '@/utils/cn';

import { TaxWorkspaceScreen } from '../../components/global-tax/TaxWorkspaceScreen';

import GlobalTaxWithholdingPage from './GlobalTaxWithholdingPage';
import { GlobalTaxOperationsPanel } from './GlobalTaxOperationsPage';

type PrimaryTab = 'configuration' | 'setup' | 'packs' | 'operations';

/**
 * Global Tax layout mirrors Time Masters / Shifts:
 * Configuration | Setup (top) → page header → KPI cards → section tabs → table.
 * Withholding remains OFF.
 */
export default function GlobalTaxConfigurationPage() {
  return (
    <Feature flag="globalTaxConfiguration" fallback={<DisabledNotice />}>
      <PageTransition>
        <WorkspaceShell />
      </PageTransition>
    </Feature>
  );
}

function DisabledNotice() {
  return (
    <PageTransition>
      <div className="space-y-4">
        <PageHeader
          title="Global Tax Configuration"
          description="Multi-country tax configuration workspace. Existing India TDS statutory rules are unchanged."
        />
        <PageNotice tone="info">
          Configuration access uses <code>globalTaxConfiguration</code>. Payroll withholding uses a
          separate flag <code>globalTaxWithholding</code> (remains false).
        </PageNotice>
      </div>
    </PageTransition>
  );
}

function WorkspaceShell() {
  const [primary, setPrimary] = useState<PrimaryTab>('configuration');
  const [configKey, setConfigKey] = useState<string>(CONFIGURATION_SCREENS[0].key);
  const [setupKey, setSetupKey] = useState<string>(SETUP_SCREENS[0].key);

  const activeScreen = useMemo(() => {
    if (primary === 'configuration') {
      return CONFIGURATION_SCREENS.find((s) => s.key === configKey) ?? CONFIGURATION_SCREENS[0];
    }
    if (primary === 'setup') {
      return SETUP_SCREENS.find((s) => s.key === setupKey) ?? SETUP_SCREENS[0];
    }
    return null;
  }, [primary, configKey, setupKey]);

  const sectionScreens = primary === 'setup' ? SETUP_SCREENS : CONFIGURATION_SCREENS;
  const activeKey = primary === 'setup' ? setupKey : configKey;
  const setActiveKey = primary === 'setup' ? setSetupKey : setConfigKey;

  return (
    <div className="space-y-5">
      {/* Top: Configuration | Setup — same role as Time Masters workspace nav */}
      <nav
        aria-label="Global Tax workspace"
        className="flex flex-wrap gap-1 border-b border-border/60 pb-0"
      >
        {(
          [
            ['configuration', 'Configuration'],
            ['setup', 'Setup'],
            ['packs', 'Country Packs'],
            ['operations', 'Ops (I/J/K)'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={cn(
              'border-b-2 px-3 pb-2.5 text-sm font-medium transition-colors',
              primary === key
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
            onClick={() => setPrimary(key)}
          >
            {label}
          </button>
        ))}
      </nav>

      {primary === 'packs' ? (
        <div className="space-y-3">
          <PageHeader
            title="Country Packs"
            description="Existing country pack / RuleSet UI. Does not switch live payroll routes."
            titleAdornment={<Globe2 className="size-5 text-primary" />}
            actions={<Badge variant="secondary">Stages 1–5 sandbox</Badge>}
          />
          <GlobalTaxWithholdingPage embedded />
        </div>
      ) : null}

      {primary === 'operations' ? (
        <div className="space-y-3">
          <PageHeader
            title="Ops (I/J/K)"
            description="Preview, parallel UAT and rollout controls. Live withholding stays OFF."
            titleAdornment={<Layers className="size-5 text-primary" />}
          />
          <GlobalTaxOperationsPanel />
        </div>
      ) : null}

      {(primary === 'configuration' || primary === 'setup') && activeScreen ? (
        <TaxWorkspaceScreen
          key={activeScreen.key}
          screenKey={activeScreen.key}
          title={activeScreen.label}
          description={activeScreen.description}
          addLabel={addLabelFor(activeScreen.key, activeScreen.label)}
          readOnly={activeScreen.key === 'AuditTrail'}
          createOnly={activeScreen.key === 'VersionAudit'}
          sectionTabs={
            <SectionTabs
              screens={sectionScreens}
              activeKey={activeKey}
              onSelect={setActiveKey}
            />
          }
        />
      ) : null}
    </div>
  );
}

/** Leaf tabs below KPIs — same chrome as ModuleSectionTabs (Shifts | Holidays | …). */
function SectionTabs({
  screens,
  activeKey,
  onSelect,
}: {
  screens: readonly { key: string; label: string }[];
  activeKey: string;
  onSelect: (key: string) => void;
}) {
  return (
    <nav
      aria-label="Section"
      className="flex flex-wrap gap-1 rounded-xl border bg-card/70 p-1"
    >
      {screens.map((screen) => {
        const active = screen.key === activeKey;
        return (
          <button
            key={screen.key}
            type="button"
            className={cn(
              'rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground',
              active && 'bg-primary/12 font-semibold text-primary shadow-sm',
            )}
            onClick={() => onSelect(screen.key)}
          >
            {screen.label}
          </button>
        );
      })}
    </nav>
  );
}

function addLabelFor(key: string, label: string) {
  if (key === 'VersionAudit') return 'Create Version';
  if (key === 'GovernmentUpdates') return 'Add Update';
  if (key === 'TaxBandsRates') return 'Add Tax Band';
  if (key === 'TaxMapping') return 'Add Mapping';
  if (key === 'CountryRules') return 'Add Country Rule';
  if (key === 'PayrollFrequency') return 'Add Frequency';
  if (key === 'ComplianceReporting') return 'Add Compliance Item';
  if (key === 'ReliefsDeclaration') return 'Add Relief';
  if (key === 'CalculationMethod') return 'Add Method';
  if (key === 'TaxableEarnings') return 'Add Taxable Earning';
  if (key === 'Applicability') return 'Add Applicability Rule';
  if (key === 'CountryTaxIdentity') return 'Add Country Tax Identity';
  if (key === 'Assignments') return 'Add Assignment';
  if (key === 'TaxTemplates') return 'Add Template';
  return `Add ${label.replace(/s$/, '')}`;
}
