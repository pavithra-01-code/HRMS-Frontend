import { Download, TrendingDown, TriangleAlert, Wallet } from 'lucide-react';
import { useState } from 'react';

import { AreaChart } from '@/components/charts/AreaChart';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';
import {
  DirectorySortableHead,
  DirectoryTableSearch,
  DirectoryTableToolbar,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useClientSort,
} from '@/components/tables/directoryTable';
import { exportTable } from '@/roles/common/demoExport';

import { SectionCard } from '../components/SectionCard';
import { SuperAdminScreen } from '../components/SuperAdminScreen';
import { SuperAdminStat } from '../components/SuperAdminStat';

const SERIES: Record<string, string | number>[] = [];

const SCENARIOS: { id: string; name: string; detail: string; cost: string }[] = [];

const DRIVERS: { name: string; impact: string; direction: string }[] = [];

/** SA-12 Attrition and cost forecasts. */
export default function AttritionAndCostForecasts() {
  const [scenario, setScenario] = useState('base');
  const [driverSearch, setDriverSearch] = useState('');

  const filteredDrivers = DRIVERS.filter((row) =>
    row.name.toLowerCase().includes(driverSearch.trim().toLowerCase()),
  );
  const {
    sortedRows: sortedDrivers,
    toggle: toggleDriverSort,
    sortedDir: driverSortDir,
  } = useClientSort(filteredDrivers, (row, columnId) => row[columnId as keyof (typeof DRIVERS)[number]]);

  return (
    <SuperAdminScreen
      title="Attrition & cost forecasts"
      description="Payroll cost against the plan, and what changes if attrition or hiring moves."
      actions={
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            exportTable(
              'attrition-cost-forecast.csv',
              SERIES,
              [
                { header: 'Month', value: (row) => row.month },
                { header: 'Actual (L)', value: (row) => row.actual || '' },
                { header: 'Forecast (L)', value: (row) => row.forecast },
              ],
              'Forecast exported',
            )
          }
        >
          <Download />
          Export
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SuperAdminStat
          label="Payroll cost"
          value="₹ 48.6 L"
          footnote="September actual"
          icon={Wallet}
        />
        <SuperAdminStat
          label="Budget"
          value="₹ 50.0 L"
          footnote="September plan"
          icon={Wallet}
          tone="info"
        />
        <SuperAdminStat
          label="Attrition"
          value="8.1%"
          footnote="Trailing 12 months"
          icon={TrendingDown}
          tone="warning"
        />
        <SuperAdminStat
          label="High risk"
          value="7"
          footnote="People flagged this week"
          icon={TriangleAlert}
          tone="danger"
        />
      </div>
      <SectionCard
        title="Actual vs forecast"
        description={`Scenario · ${SCENARIOS.find((item) => item.id === scenario)?.name ?? 'Base'}`}
      >
        <AreaChart
          data={SERIES}
          xKey="month"
          height={240}
          series={[
            { key: 'actual', label: 'Actual ₹ L', color: 'var(--chart-1)' },
            { key: 'forecast', label: 'Forecast ₹ L', color: 'var(--chart-2)' },
          ]}
        />
      </SectionCard>
      <div className="grid gap-4 md:grid-cols-3">
        {SCENARIOS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setScenario(item.id)}
            className={cn(
              'rounded-xl border bg-card p-4 text-left',
              scenario === item.id && 'border-primary ring-2 ring-primary/30',
            )}
          >
            <p className="font-medium">{item.name}</p>
            <p className="text-sm text-muted-foreground">{item.detail}</p>
            <p className="mt-2 text-lg font-semibold">{item.cost}</p>
          </button>
        ))}
      </div>
      <SectionCard title="Cost drivers">
        <DirectoryTableToolbar>
          <DirectoryTableSearch onSearch={setDriverSearch} placeholder="Search drivers" />
        </DirectoryTableToolbar>
        <Table>
          <TableHeader>
            <TableRow>
              <DirectorySortableHead
                label="Driver"
                sorted={driverSortDir('name')}
                onSort={() => toggleDriverSort('name')}
              />
              <DirectorySortableHead
                label="Impact"
                sorted={driverSortDir('impact')}
                onSort={() => toggleDriverSort('impact')}
              />
              <TableHead>Direction</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedDrivers.map((row) => (
              <TableRow key={row.name}>
                <TableCell>{row.name}</TableCell>
                <TableCell className="tabular-nums">{row.impact}</TableCell>
                <TableCell>
                  <StatusBadge
                    label={row.direction}
                    tone={row.direction === 'Up' ? 'warning' : 'success'}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </SectionCard>
    </SuperAdminScreen>
  );
}
