import { createColumnHelper } from '@tanstack/react-table';
import { BellRing, BookOpen, Eye, UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { ProgressCell } from '@/components/common/ProgressCell';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions, type RowAction } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';
import type { Option } from '@/types/common/common.types';
import { cn } from '@/utils/cn';

import {
  COURSE_CATEGORY_META,
  COURSE_CATEGORY_OPTIONS,
  COURSE_FORMAT_LABELS,
  COURSE_FORMAT_OPTIONS,
} from '../constants/learning.constants';
import type { Course } from '../types/learning.types';
import { courseStats, durationLabel, remindable, type CourseStats } from '../utils/courseStats';

interface CourseRow {
  course: Course;
  stats: CourseStats;
}

interface CourseCatalogueProps {
  courses: readonly Course[];
  onOpen: (course: Course) => void;
  onAssign: (course: Course) => void;
  onRemind: (course: Course) => void;
}

const MANDATORY = 'MANDATORY';
const OPTIONAL = 'OPTIONAL';
const REQUIREMENT_OPTIONS: Option[] = [
  { value: MANDATORY, label: 'Mandatory' },
  { value: OPTIONAL, label: 'Optional' },
];

const column = createColumnHelper<CourseRow>();

/** The course catalogue with search, filters, sorting and the grid/table switch. */
export function CourseCatalogue({ courses, onOpen, onAssign, onRemind }: CourseCatalogueProps) {
  const format = useFormatters();
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [category, setCategory] = useState<string>();
  const [courseFormat, setCourseFormat] = useState<string>();
  const [requirement, setRequirement] = useState<string>();

  const needle = query.trim().toLowerCase();
  const rows: CourseRow[] = courses
    .filter(
      (course) =>
        (!category || course.category === category) &&
        (!courseFormat || course.format === courseFormat) &&
        (!requirement || course.mandatory === (requirement === MANDATORY)) &&
        `${course.title} ${course.owner}`.toLowerCase().includes(needle),
    )
    .map((course) => ({ course, stats: courseStats(course) }));

  const columns = useMemo(
    () => [
      column.accessor(({ course }) => course.title, {
        id: 'course',
        header: 'Course',
        cell: ({ row }) => {
          const { course } = row.original;
          return (
            <span className="block min-w-0 space-y-0.5">
              <span className="line-clamp-2 font-semibold">{course.title}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {durationLabel(course.durationMinutes)} · {COURSE_FORMAT_LABELS[course.format]}
              </span>
            </span>
          );
        },
      }),
      column.accessor(({ course }) => COURSE_CATEGORY_META[course.category].label, {
        id: 'category',
        header: 'Category',
        cell: ({ row }) => {
          const meta = COURSE_CATEGORY_META[row.original.course.category];
          return <StatusBadge tone={meta.tone} label={meta.label} dot={false} />;
        },
      }),
      column.accessor(({ course }) => (course.mandatory ? 'Mandatory' : 'Optional'), {
        id: 'status',
        header: 'Status',
        cell: ({ getValue, row }) => (
          <StatusBadge
            label={getValue()}
            tone={row.original.course.mandatory ? 'warning' : 'neutral'}
          />
        ),
      }),
      column.accessor(({ course }) => course.owner, {
        id: 'trainer',
        header: 'Trainer',
        cell: ({ getValue }) => <span className="text-[13px]">{getValue()}</span>,
      }),
      column.accessor(({ stats }) => stats.assigned, {
        id: 'participants',
        header: 'Participants',
        cell: ({ getValue }) => <span className="text-[13px] tabular-nums">{getValue()}</span>,
      }),
      column.accessor(({ stats }) => stats.completion, {
        id: 'completion',
        header: 'Completion',
        cell: ({ row }) => {
          const { course, stats } = row.original;
          return (
            <ProgressCell
              value={stats.completion}
              label={`${course.title} completion`}
              fillClassName={TONE_STYLES[COURSE_CATEGORY_META[course.category].tone].solid}
            >
              <span className={cn('whitespace-nowrap', stats.overdue && 'text-destructive')}>
                {stats.overdue ? `${stats.overdue} overdue` : `${stats.inProgress} in progress`}
              </span>
            </ProgressCell>
          );
        },
      }),
      column.accessor(({ course }) => course.createdAt, {
        id: 'date',
        header: 'Date',
        meta: { label: 'Date added' },
        cell: ({ getValue }) => (
          <span className="text-[13px] whitespace-nowrap">{format.date(getValue())}</span>
        ),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { headerClassName: 'text-right', cellClassName: 'text-right', label: 'Actions' },
        cell: ({ row }) => {
          const { course } = row.original;
          const pending = remindable(course);
          const actions: RowAction[] = [
            { label: 'View', icon: Eye, onSelect: () => onOpen(course) },
            {
              label: 'Assign learners',
              icon: UserPlus,
              onSelect: () => onAssign(course),
              permission: PERMISSIONS.LEARNING.MANAGE,
            },
          ];
          if (pending) {
            actions.push({
              label: `Remind ${pending} learners`,
              icon: BellRing,
              onSelect: () => onRemind(course),
              permission: PERMISSIONS.LEARNING.MANAGE,
            });
          }
          return <DataTableRowActions label={course.title} actions={actions} />;
        },
      }),
    ],
    [format, onOpen, onAssign, onRemind],
  );

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-base font-semibold">Course catalogue</h2>
        <p className="text-[13px] text-muted-foreground">
          {courses.length} courses · mandatory courses first
        </p>
      </div>
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.course.id}
        onRowClick={(row) => onOpen(row.course)}
        empty={
          <EmptyState
            icon={BookOpen}
            title="No courses match"
            description="Try another search or filter."
          />
        }
        toolbar={(table) => (
          <DataTableToolbar
            table={table}
            search={
              <SearchInput key={searchKey} onSearch={setQuery} placeholder="Search courses" />
            }
            filters={
              <FilterPanel
                activeCount={[category, courseFormat, requirement].filter(Boolean).length}
                onReset={() => {
                  setCategory(undefined);
                  setCourseFormat(undefined);
                  setRequirement(undefined);
                  setQuery('');
                  setSearchKey((key) => key + 1);
                }}
              >
                <FilterSelect
                  label="Categories"
                  value={category}
                  options={COURSE_CATEGORY_OPTIONS}
                  onChange={setCategory}
                />
                <FilterSelect
                  label="Formats"
                  value={courseFormat}
                  options={COURSE_FORMAT_OPTIONS}
                  onChange={setCourseFormat}
                />
                <FilterSelect
                  label="Statuses"
                  value={requirement}
                  options={REQUIREMENT_OPTIONS}
                  onChange={setRequirement}
                />
              </FilterPanel>
            }
          />
        )}
      />
    </section>
  );
}
