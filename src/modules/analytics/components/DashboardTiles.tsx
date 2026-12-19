import { BarChart } from '@/components/charts/BarChart';
import { ChartCard } from '@/components/charts/ChartCard';
import { PieChart } from '@/components/charts/PieChart';
import { PersonCell } from '@/components/common/PersonCell';
import { ProgressBar } from '@/components/common/ProgressBar';

import type { StudioOverview } from '../types/analytics.types';

const TILE_HEIGHT = 220;
const GENDER_COLORS: Record<string, string> = {
  female: 'var(--violet)',
  male: 'var(--primary)',
};

/** Pre-built tiles under the explorer: diversity, tenure, span of control and location. */
export function DashboardTiles({ overview }: { overview: StudioOverview }) {
  const widest = overview.span.managers[0]?.directs ?? 0;
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-4">
      <ChartCard title="Gender diversity" description="Active people today">
        <PieChart
          data={overview.gender.map((row) => ({
            key: row.key,
            label: row.label,
            value: row.count,
            color: GENDER_COLORS[row.key],
          }))}
          height={TILE_HEIGHT}
          innerRadius={52}
          centerLabel={{ value: `${overview.femaleShare}%`, caption: 'women' }}
        />
      </ChartCard>
      <ChartCard title="Tenure distribution" description="People by years since joining">
        <BarChart
          data={overview.tenure.map((row) => ({ label: row.label, people: row.count }))}
          xKey="label"
          series={[{ key: 'people', label: 'People', color: 'var(--info)' }]}
          height={TILE_HEIGHT}
        />
      </ChartCard>
      <ChartCard
        title="Span of control"
        description={`Managers average ${overview.span.average} direct reports`}
      >
        <ul className="space-y-3">
          {overview.span.managers.map((item) => (
            <li key={item.manager.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <PersonCell
                  name={item.manager.fullName}
                  avatarUrl={item.manager.avatarUrl}
                  subtitle={item.department || item.designation}
                  size="sm"
                />
                <span className="shrink-0 text-[13px] font-semibold tabular-nums">
                  {item.directs}
                </span>
              </div>
              <ProgressBar
                value={widest ? (item.directs / widest) * 100 : 0}
                label={`${item.manager.fullName} direct reports`}
                barClassName="bg-primary"
              />
            </li>
          ))}
        </ul>
      </ChartCard>
      <ChartCard title="Headcount by location" description="Remote counts as its own location">
        <BarChart
          data={overview.locations.map((row) => ({ label: row.label, people: row.count }))}
          xKey="label"
          series={[{ key: 'people', label: 'People', color: 'var(--success)' }]}
          layout="vertical"
          height={TILE_HEIGHT}
        />
      </ChartCard>
    </div>
  );
}
