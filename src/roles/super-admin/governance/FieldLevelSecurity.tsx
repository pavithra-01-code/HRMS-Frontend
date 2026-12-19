import { Eye, Shield } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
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
import { notify } from '@/services/notification/toast.service';

import { SectionCard } from '../components/SectionCard';
import { SuperAdminScreen } from '../components/SuperAdminScreen';

const LEVELS = ['edit', 'view', 'masked', 'hidden', 'self'] as const;
type Level = (typeof LEVELS)[number];

const META: Record<Level, { label: string; tone: StatusTone }> = {
  edit: { label: 'Edit', tone: 'success' },
  view: { label: 'View', tone: 'info' },
  masked: { label: 'Masked', tone: 'warning' },
  hidden: { label: 'Hidden', tone: 'danger' },
  self: { label: 'Self only', tone: 'primary' },
};

const ROLES = [
  'Super Admin',
  'HR Admin',
  'Payroll Admin',
  'Manager',
  'Team Lead',
  'Member',
] as const;

const FIELDS: { name: string; key: string; access: Level[] }[] = [
  {
    name: 'Salary & CTC',
    key: 'pay.salary',
    access: ['edit', 'view', 'edit', 'hidden', 'hidden', 'self'],
  },
  {
    name: 'Bank account',
    key: 'pay.bank',
    access: ['edit', 'masked', 'edit', 'hidden', 'hidden', 'self'],
  },
  {
    name: 'PAN / Aadhaar / passport',
    key: 'hr.national_id',
    access: ['edit', 'edit', 'masked', 'hidden', 'hidden', 'self'],
  },
  {
    name: 'Medical records',
    key: 'hr.medical',
    access: ['view', 'edit', 'hidden', 'hidden', 'hidden', 'self'],
  },
  {
    name: 'Performance rating',
    key: 'talent.rating',
    access: ['view', 'view', 'hidden', 'edit', 'view', 'self'],
  },
  {
    name: 'Home address',
    key: 'hr.address',
    access: ['view', 'edit', 'view', 'hidden', 'hidden', 'self'],
  },
  {
    name: 'Personal phone',
    key: 'hr.phone',
    access: ['view', 'edit', 'hidden', 'masked', 'masked', 'self'],
  },
  {
    name: 'Date of birth',
    key: 'hr.dob',
    access: ['view', 'edit', 'view', 'masked', 'masked', 'self'],
  },
];

function nextLevel(level: Level): Level {
  const index = LEVELS.indexOf(level);
  return LEVELS[(index + 1) % LEVELS.length] ?? 'view';
}

/** SA-6 Field-level security. Cells cycle Edit, View, Masked, Hidden, Self only. */
export default function FieldLevelSecurity() {
  const [rows, setRows] = useState(FIELDS);
  const [simulating, setSimulating] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = rows.filter((row) => {
    const needle = search.trim().toLowerCase();
    if (!needle) return true;
    return row.name.toLowerCase().includes(needle) || row.key.toLowerCase().includes(needle);
  });
  const { sortedRows, toggle, sortedDir } = useClientSort(filtered, (row, columnId) => {
    if (columnId === 'name') return row.name;
    return row.key;
  });

  return (
    <SuperAdminScreen
      title="Field-level security & masking"
      description="Decide which roles can edit, view, see masked, or not see each sensitive field."
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setSimulating((current) => !current);
              notify.info(simulating ? 'Simulation closed' : 'Simulation needs a live user from Access');
            }}
          >
            <Eye />
            Simulate as user
          </Button>
          <Button
            type="button"
            onClick={() =>
              notify.success('Policy saved', 'A second Super Admin still needs to approve it.')
            }
          >
            <Shield />
            Save policy
          </Button>
        </>
      }
    >
      <div className="flex flex-wrap gap-2">
        {LEVELS.map((level) => (
          <StatusBadge
            key={level}
            label={level === 'masked' ? 'Masked · ••••1234' : META[level].label}
            tone={META[level].tone}
          />
        ))}
      </div>
      {simulating && (
        <p className="rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-sm">
          Simulation: Member sees Self only on every field below. Nothing is saved until you save
          the policy.
        </p>
      )}
      <SectionCard title="Sensitive fields" description="Rows = fields · columns = roles">
        <DirectoryTableToolbar>
          <DirectoryTableSearch onSearch={setSearch} placeholder="Search fields" />
        </DirectoryTableToolbar>
        <Table>
          <TableHeader>
            <TableRow>
              <DirectorySortableHead
                label="Field"
                sorted={sortedDir('name')}
                onSort={() => toggle('name')}
              />
              {ROLES.map((role) => (
                <TableHead key={role}>{role}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedRows.map((row) => (
              <TableRow key={row.key}>
                <TableCell>
                  <p className="font-medium">{row.name}</p>
                  <p className="text-xs text-muted-foreground">{row.key}</p>
                </TableCell>
                {row.access.map((level, column) => {
                  const meta = META[level];
                  return (
                    <TableCell key={`${row.key}-${ROLES[column] ?? column}`}>
                      <button
                        type="button"
                        onClick={() =>
                          setRows((current) =>
                            current.map((item) =>
                              item.key === row.key
                                ? {
                                    ...item,
                                    access: item.access.map((value, cell) =>
                                      cell === column ? nextLevel(value) : value,
                                    ),
                                  }
                                : item,
                            ),
                          )
                        }
                        aria-label={`${row.name} for ${ROLES[column] ?? 'role'}`}
                      >
                        <StatusBadge label={meta.label} tone={meta.tone} />
                      </button>
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p className="mt-3 text-xs text-muted-foreground">
          {rows.length} sensitive fields · last changed Oct 2 by System Administrator
        </p>
      </SectionCard>
      <div className="grid gap-4 md:grid-cols-3">
        <SectionCard title="Enforced in three places">
          <p className="text-sm text-muted-foreground">
            React hides the field, the API strips it from responses, and the database masks the
            column.
          </p>
        </SectionCard>
        <SectionCard title="Upward rule">
          <p className="text-sm text-muted-foreground">
            No one sees confidential data of people above them in the reporting line, whatever their
            role.
          </p>
        </SectionCard>
        <SectionCard title="Every change is audited">
          <p className="text-sm text-muted-foreground">
            Policy edits need a second Super Admin to approve and appear in the audit trail.
          </p>
        </SectionCard>
      </div>
    </SuperAdminScreen>
  );
}
