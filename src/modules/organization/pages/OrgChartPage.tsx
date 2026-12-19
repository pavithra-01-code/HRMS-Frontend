import { Building2, Briefcase, Network, Plus, Users } from 'lucide-react';
import { useState } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useDepartmentOptions } from '@/modules/employee';
import { PERMISSIONS } from '@/permissions/permissions';

import { OrgChart } from '../components/OrgChart';
import { PersonSheet } from '../components/PersonSheet';
import { PositionDialog } from '../components/PositionDialog';
import { PositionsTable } from '../components/PositionsTable';
import { ORG_TABS, ORGANIZATION_ROUTES } from '../constants/organization.constants';
import { useOrgChart, usePositions } from '../hooks/useOrganization';
import type { OrgPerson } from '../types/organization.types';
import { averageSpan } from '../utils/orgTree';

/** HR-5: the reporting tree and the approved positions behind it. */
export default function OrgChartPage() {
  const title = useNavItemLabel(ORGANIZATION_ROUTES.chart, 'Org Chart & Positions');
  usePageTitle(title);

  const { can } = usePermission();
  const chart = useOrgChart();
  const positions = usePositions();
  const departments = useDepartmentOptions();
  const [tab, setTab] = useState<string>(ORG_TABS.CHART);
  const [selected, setSelected] = useState<OrgPerson | null>(null);
  const [creating, setCreating] = useState(false);

  const people = chart.data?.people ?? [];
  const allPositions = positions.data?.positions ?? [];
  const vacancies = allPositions
    .filter((position) => position.status === 'OPEN')
    .reduce((sum, position) => sum + position.budgeted - position.holders.length, 0);
  const departmentCount = new Set(people.map((person) => person.departmentId)).size;

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Reporting lines across the organisation and the positions approved for each team."
        actions={
          can(PERMISSIONS.ORGANIZATION.MANAGE) && (
            <Button onClick={() => setCreating(true)} disabled={!positions.data}>
              <Plus aria-hidden />
              New position
            </Button>
          )
        }
      />

      <StatGrid>
        <KpiCard
          label="People in the chart"
          value={String(people.length)}
          icon={Users}
          tone="primary"
          footnote="Active employees"
        />
        <KpiCard
          label="Departments"
          value={String(departmentCount)}
          icon={Building2}
          tone="violet"
          footnote="Including leadership"
        />
        <KpiCard
          label="Open seats"
          value={String(vacancies)}
          icon={Briefcase}
          tone="warning"
          footnote={`Across ${allPositions.filter((p) => p.status === 'OPEN').length} positions`}
        />
        <KpiCard
          label="Average span of control"
          value={averageSpan(people).toFixed(1)}
          icon={Network}
          tone="info"
          footnote="Direct reports per manager"
        />
      </StatGrid>

      <Tabs value={tab} onValueChange={setTab} className="gap-4">
        <TabsList>
          <TabsTrigger value={ORG_TABS.CHART} className="px-4">
            Org chart
          </TabsTrigger>
          <TabsTrigger value={ORG_TABS.POSITIONS} className="px-4">
            Positions
          </TabsTrigger>
        </TabsList>
        <TabsContent value={ORG_TABS.CHART}>
          <QueryState
            query={chart}
            loading={<LoadingState variant="page" />}
            isEmpty={(data) => !data?.people?.length}
            empty={<EmptyState title="No reporting lines yet" />}
          >
            {(data) => <OrgChart people={data.people ?? []} onSelect={setSelected} />}
          </QueryState>
        </TabsContent>
        <TabsContent value={ORG_TABS.POSITIONS}>
          <QueryState query={positions} loading={<LoadingState variant="page" />}>
            {(data) => (
              <PositionsTable positions={data.positions} departments={departments.data ?? []} />
            )}
          </QueryState>
        </TabsContent>
      </Tabs>

      <PersonSheet
        person={selected}
        people={people}
        onOpenChange={(open) => !open && setSelected(null)}
        onSelect={setSelected}
      />
      <PositionDialog
        open={creating}
        onOpenChange={setCreating}
        departments={departments.data ?? []}
        grades={positions.data?.grades ?? []}
        locations={positions.data?.locations ?? []}
      />
    </PageTransition>
  );
}
