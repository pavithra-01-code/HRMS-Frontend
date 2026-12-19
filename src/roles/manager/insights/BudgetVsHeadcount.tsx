import { CircleCheck, Download, Users, Wallet } from 'lucide-react';

import { ProgressBar } from '@/components/common/ProgressBar';
import { Button } from '@/components/ui/button';
import { exportTable } from '@/roles/common/demoExport';

import { ManagerScreen } from '../components/ManagerScreen';
import { ManagerStat } from '../components/ManagerStat';
import { SectionCard } from '../components/SectionCard';

const SQUADS: { name: string; detail: string; value: number }[] = [];

const LINES: string[][] = [];

/** M-13 · Budget vs Headcount. */
export default function BudgetVsHeadcount() {
  return (
    <ManagerScreen
      title="Budget vs headcount"
      documentTitle="Budget vs Headcount"
      description="FY 2026-27 people budget for Engineering. Actuals sync from payroll after each run."
      actions={
        <Button
          variant="outline"
          onClick={() =>
            exportTable(
              'budget-vs-headcount.csv',
              SQUADS,
              [
                { header: 'Squad', value: (row) => row.name },
                { header: 'Budget detail', value: (row) => row.detail },
                { header: 'Utilisation %', value: (row) => row.value },
              ],
              'Budget exported',
            )
          }
        >
          <Download aria-hidden /> Export
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <ManagerStat label="Annual budget" value="—" footnote="People cost" icon={Wallet} />
        <ManagerStat
          label="Spent YTD"
          value="—"
          footnote="From payroll when available"
          icon={Wallet}
          tone="info"
        />
        <ManagerStat
          label="Forecast year-end"
          value="—"
          footnote="Live forecast is not on this page yet"
          icon={CircleCheck}
          tone="success"
        />
        <ManagerStat label="Headcount" value="—" footnote="Open roles from hiring" icon={Users} />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <SectionCard title="By squad · YTD vs plan" description="₹ lakh · plan to date is 50%">
            <ul className="space-y-3">
              {SQUADS.map((squad) => (
                <li key={squad.name}>
                  <div className="mb-1 flex justify-between text-[13px]">
                    <span>
                      {squad.name} · {squad.detail}
                    </span>
                    <span className="tabular-nums">{squad.value}%</span>
                  </div>
                  <ProgressBar value={squad.value} label={squad.name} />
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>
        <SectionCard title="Cost lines" description="YTD actual vs plan to date">
          <ul className="space-y-2 text-[13px]">
            {LINES.map(([name, actual, plan]) => (
              <li key={name} className="flex justify-between gap-3">
                <span>{name}</span>
                <span className="text-muted-foreground tabular-nums">
                  {actual} / {plan}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 rounded-lg bg-warning/15 px-3 py-2 text-xs text-warning">
            Overtime is 31% over plan. Monthly Platform incident weeks. Hiring 1 SRE would cost less
            than current overtime.
          </p>
        </SectionCard>
      </div>
    </ManagerScreen>
  );
}
