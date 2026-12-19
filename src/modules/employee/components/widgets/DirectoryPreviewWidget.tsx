import { EllipsisVertical } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { ChartCard } from '@/components/charts/ChartCard';
import { ProgressCell } from '@/components/common/ProgressCell';
import { SearchInput } from '@/components/common/SearchInput';
import { STATUS_TONE_FILL } from '@/components/common/tones';
import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';
import { cn } from '@/utils/cn';
import { formatDuration } from '@/utils/format/formatDuration';

import {
  EMPLOYEE_ROUTES,
  EMPLOYEE_STATUS_META,
  WEEKLY_TARGET_MINUTES,
} from '../../constants/employee.constants';
import { useEmployees } from '../../hooks/useEmployees';
import type { Employee } from '../../types/employee.types';
import { EmployeeStatusBadge } from '../EmployeeStatusBadge';

const PAGE_SIZE = 5;
const PAGE_WINDOW = 3;
const PAGE_BUTTON_CLASSES = 'h-9 rounded-lg px-3 font-medium shadow-none sm:px-4';

function WorkHours({ employee }: { employee: Employee }) {
  if (employee.weekWorkedMinutes === undefined) {
    return <span className="text-muted-foreground">—</span>;
  }
  const { tone } = EMPLOYEE_STATUS_META[employee.status];
  return (
    <ProgressCell
      value={(employee.weekWorkedMinutes / WEEKLY_TARGET_MINUTES) * 100}
      label={`Hours this week for ${employee.fullName}`}
      fillClassName={STATUS_TONE_FILL[tone]}
    >
      <span className="text-sm font-medium whitespace-nowrap text-foreground tabular-nums">
        {formatDuration(employee.weekWorkedMinutes)}
      </span>
    </ProgressCell>
  );
}

/** First few people in the user's scope, newest first, with search and paging. */
export default function DirectoryPreviewWidget() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const employees = useEmployees({
    page,
    pageSize: PAGE_SIZE,
    search: search || undefined,
    sortBy: 'dateOfJoining',
    sortDir: 'desc',
  });
  const title = useNavItemLabel(EMPLOYEE_ROUTES.list, 'Employee Directory');
  const navigate = useNavigate();
  const format = useFormatters();
  const { can } = usePermission();
  const canEdit = can(PERMISSIONS.EMPLOYEE.EDIT);

  return (
    <ChartCard
      title={title}
      description="Live status of your team members today"
      action={
        <div className="flex items-center gap-2">
          <SearchInput
            placeholder="Search employee"
            className="hidden sm:block sm:w-auto"
            inputClassName="h-10 rounded-lg border-input bg-card shadow-none dark:bg-card"
            onSearch={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />
          <Button asChild variant="outline" className="h-10 rounded-lg px-4 font-medium">
            <Link to={EMPLOYEE_ROUTES.list}>See Details</Link>
          </Button>
        </div>
      }
    >
      <QueryState
        query={employees}
        loading={<LoadingState rows={PAGE_SIZE} />}
        isEmpty={(data) => data.total === 0}
        empty={<EmptyState title="No employees found" />}
      >
        {(data) => {
          const start = Math.max(1, Math.min(data.page - 1, data.totalPages - PAGE_WINDOW + 1));
          const pages = Array.from(
            { length: Math.min(PAGE_WINDOW, data.totalPages) },
            (_, index) => start + index,
          );

          return (
            <div>
              <ul className="space-y-2">
                {data.items.map((employee) => (
                  <li key={employee.id}>
                    <div
                      className="flex cursor-pointer items-center gap-3 rounded-xl border bg-card/40 px-3 py-2.5 transition-colors hover:border-primary/25 hover:bg-accent/40"
                      onClick={() => void navigate(EMPLOYEE_ROUTES.detail(employee.id))}
                    >
                      <PreviewableEmployeeAvatar
                        name={employee.fullName}
                        src={employee.avatarUrl}
                        className="size-10 shrink-0"
                        employee={employee}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{employee.fullName}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {[employee.designation, employee.departmentName].filter(Boolean).join(' · ')}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{employee.workEmail}</p>
                      </div>
                      <div className="hidden shrink-0 text-right sm:block">
                        <EmployeeStatusBadge
                          status={employee.status}
                          className="h-7 px-3 text-[13px]"
                        />
                        <div className="mt-1 text-xs text-muted-foreground">
                          <WorkHours employee={employee} />
                        </div>
                      </div>
                      <div onClick={(event) => event.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 text-muted-foreground"
                              aria-label={`Actions for ${employee.fullName}`}
                            >
                              <EllipsisVertical />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link to={EMPLOYEE_ROUTES.detail(employee.id)}>View profile</Link>
                            </DropdownMenuItem>
                            {canEdit && (
                              <DropdownMenuItem asChild>
                                <Link to={EMPLOYEE_ROUTES.edit(employee.id)}>Edit details</Link>
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-sm">
                <p className="text-[15px] text-muted-foreground">
                  Showing {data.items.length} of {format.number(data.total)} employees
                </p>
                <nav aria-label="Directory pages" className="flex items-center gap-1.5 sm:gap-2">
                  <Button
                    variant="outline"
                    className={PAGE_BUTTON_CLASSES}
                    disabled={data.page <= 1}
                    onClick={() => setPage(data.page - 1)}
                  >
                    Previous
                  </Button>
                  {pages.map((number) => (
                    <Button
                      key={number}
                      variant={number === data.page ? 'soft' : 'outline'}
                      className={cn(PAGE_BUTTON_CLASSES, 'w-9 px-0')}
                      aria-current={number === data.page ? 'page' : undefined}
                      onClick={() => setPage(number)}
                    >
                      {number}
                    </Button>
                  ))}
                  <Button
                    variant="outline"
                    className={PAGE_BUTTON_CLASSES}
                    disabled={data.page >= data.totalPages}
                    onClick={() => setPage(data.page + 1)}
                  >
                    Next
                  </Button>
                </nav>
              </div>
            </div>
          );
        }}
      </QueryState>
    </ChartCard>
  );
}
