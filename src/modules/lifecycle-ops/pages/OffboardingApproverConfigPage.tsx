import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Settings2, ShieldCheck, Users } from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  offboardingApproverConfigApi,
  offboardingApproverConfigKeys,
} from '@/services/hrms/offboardingApproverConfig';

import { OffboardingApproverConfigDrawer } from '../components/OffboardingApproverConfigDrawer';

function formatDate(value?: string | null) {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

/**
 * Approver Configuration tab: displays live parallel-approval settings,
 * Department Head mappings, and HR Approver mappings, with a button to open
 * the Loan Policy-style configuration drawer for editing.
 */
export default function OffboardingApproverConfigPage() {
  const queryClient = useQueryClient();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const settingsQuery = useQuery({
    queryKey: offboardingApproverConfigKeys.settings,
    queryFn: () => offboardingApproverConfigApi.settings(),
  });

  const deptHeadsQuery = useQuery({
    queryKey: offboardingApproverConfigKeys.departmentHeads({}),
    queryFn: () => offboardingApproverConfigApi.departmentHeads({}),
  });

  const hrApproversQuery = useQuery({
    queryKey: offboardingApproverConfigKeys.hrApprovers({}),
    queryFn: () => offboardingApproverConfigApi.hrApprovers({}),
  });

  const settings = settingsQuery.data;
  const deptHeads = deptHeadsQuery.data ?? [];
  const hrApprovers = hrApproversQuery.data ?? [];
  const activeDeptHeads = deptHeads.filter((m) => m.status === 'Active');
  const activeHrApprovers = hrApprovers.filter((m) => m.status === 'Active');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Approver Configuration</h1>
          <p className="text-sm text-muted-foreground">
            Reporting Manager, Department Head, and HR parallel resignation approval settings and mappings.
          </p>
        </div>
        <Button onClick={() => setDrawerOpen(true)}>
          <Settings2 className="mr-2 h-4 w-4" />
          Configure Approvers
        </Button>
      </div>

      {/* Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Parallel Approval</CardDescription>
            <CardTitle className="text-lg">
              {settingsQuery.isLoading ? (
                'Loading…'
              ) : settings?.parallelApprovalEnabled ? (
                <Badge variant="default">Enabled</Badge>
              ) : (
                <Badge variant="secondary">Disabled</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {settings?.overallApprovalRule || 'All three approvals required'}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>DH Assignment Method</CardDescription>
            <CardTitle className="text-lg">
              {settingsQuery.isLoading
                ? 'Loading…'
                : settings?.departmentHeadAssignmentMethod || 'Department-wise'}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Approval mode: {settings?.approvalMode || 'Parallel'}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Department Heads Mapped</CardDescription>
            <CardTitle className="text-2xl">{activeDeptHeads.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {deptHeads.length} total mapping{deptHeads.length === 1 ? '' : 's'}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>HR Approvers Mapped</CardDescription>
            <CardTitle className="text-2xl">{activeHrApprovers.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {hrApprovers.length} total mapping{hrApprovers.length === 1 ? '' : 's'}
          </CardContent>
        </Card>
      </div>

      {/* Department Head Mappings */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4 text-primary" />
              Department Head Mapping
            </CardTitle>
            <CardDescription>
              Effective-dated Department Head assignments for parallel resignation approval.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={() => setDrawerOpen(true)}>
            Manage
          </Button>
        </CardHeader>
        <CardContent>
          {deptHeadsQuery.isLoading ? (
            <p className="py-4 text-sm text-muted-foreground">Loading Department Head mappings…</p>
          ) : deptHeads.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">
              No Department Head mappings configured yet. Click Configure Approvers to add one.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Department</TableHead>
                  <TableHead>Department Head</TableHead>
                  <TableHead>Employee ID</TableHead>
                  <TableHead>Backup</TableHead>
                  <TableHead>Effective</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deptHeads.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.departmentName}</TableCell>
                    <TableCell>{item.primaryApproverName}</TableCell>
                    <TableCell>{item.primaryEmployeeCode}</TableCell>
                    <TableCell>{item.backupApproverName || '—'}</TableCell>
                    <TableCell>{formatDate(item.effectiveFrom)}</TableCell>
                    <TableCell>
                      <Badge variant={item.status === 'Active' ? 'default' : 'secondary'}>
                        {item.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* HR Approver Mappings */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-primary" />
              HR Approver Mapping
            </CardTitle>
            <CardDescription>
              Coverage-based HR approval assignments for resignation requests.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={() => setDrawerOpen(true)}>
            Manage
          </Button>
        </CardHeader>
        <CardContent>
          {hrApproversQuery.isLoading ? (
            <p className="py-4 text-sm text-muted-foreground">Loading HR Approver mappings…</p>
          ) : hrApprovers.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">
              No HR Approver mappings configured yet. Click Configure Approvers to add one.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Coverage</TableHead>
                  <TableHead>Department / Entity</TableHead>
                  <TableHead>HR Approver</TableHead>
                  <TableHead>Employee ID</TableHead>
                  <TableHead>Effective</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {hrApprovers.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.coverageType}</TableCell>
                    <TableCell>{item.departmentName || item.entityName || 'All'}</TableCell>
                    <TableCell>{item.primaryApproverName}</TableCell>
                    <TableCell>{item.primaryEmployeeCode}</TableCell>
                    <TableCell>{formatDate(item.effectiveFrom)}</TableCell>
                    <TableCell>
                      <Badge variant={item.status === 'Active' ? 'default' : 'secondary'}>
                        {item.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <OffboardingApproverConfigDrawer
        open={drawerOpen}
        onOpenChange={(next) => {
          setDrawerOpen(next);
          if (!next) {
            void queryClient.invalidateQueries({ queryKey: offboardingApproverConfigKeys.all });
          }
        }}
      />
    </div>
  );
}
