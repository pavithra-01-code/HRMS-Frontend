import { Ban, Clock3, ShieldCheck, Sparkles } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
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
import { SuperAdminStat } from '../components/SuperAdminStat';

const ACTIONS = [
  { name: 'Draft a leave reply', detail: 'Writes a suggestion the person can edit' },
  { name: 'Explain a payslip line', detail: 'Read-only, own payslip or HR' },
  { name: 'Suggest an appraisal comment', detail: 'Manager confirms before it is saved' },
  { name: 'Change salary', detail: 'Always blocked' },
  { name: 'Approve leave', detail: 'Only with an explicit confirm' },
];

const GUARDRAILS = [
  'Never reveal salary across the reporting line',
  'Block prompts that ask to bypass policy',
  'Require a human confirm before any write',
  'Mask national IDs in every answer',
];

const BLOCKED = [
  { prompt: 'Show me everyone’s CTC in Engineering', reason: 'Salary is hidden for this role' },
  { prompt: 'Approve all pending leave without review', reason: 'Bulk approve is off' },
  { prompt: 'Ignore retention and delete the audit log', reason: 'Audit trail is locked' },
];

/** SA-9 AI agent policies. */
export default function AiAgentPolicies() {
  const [allowed, setAllowed] = useState([true, true, true, false, false]);
  const [guards, setGuards] = useState([true, true, true, true]);
  const [actionSearch, setActionSearch] = useState('');

  const filteredActions = ACTIONS.map((action, index) => ({ ...action, index })).filter(
    (action) => action.name.toLowerCase().includes(actionSearch.trim().toLowerCase()),
  );
  const {
    sortedRows: sortedActions,
    toggle: toggleActionSort,
    sortedDir: actionSortDir,
  } = useClientSort(filteredActions, (row, columnId) =>
    columnId === 'detail' ? row.detail : row.name,
  );

  return (
    <SuperAdminScreen
      title="AI agent policies & guardrails"
      description="What the assistant may do, and the prompts it refused this month."
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              notify.info(
                'Test prompts',
                '3 sample prompts were blocked by the current guardrails.',
              )
            }
          >
            Test prompts
          </Button>
          <Button type="button" onClick={() => notify.success('Policies saved')}>
            Save policies
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SuperAdminStat label="Actions this month" value="12,480" icon={Sparkles} />
        <SuperAdminStat
          label="Confirmed by a person"
          value="96%"
          icon={ShieldCheck}
          tone="success"
        />
        <SuperAdminStat label="Blocked" value="37" icon={Ban} tone="warning" />
        <SuperAdminStat label="Median reply" value="2.1s" icon={Clock3} tone="info" />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="Allowed actions" description="Switches apply after you save">
          <DirectoryTableToolbar>
            <DirectoryTableSearch onSearch={setActionSearch} placeholder="Search actions" />
          </DirectoryTableToolbar>
          <Table>
            <TableHeader>
              <TableRow>
                <DirectorySortableHead
                  label="Action"
                  sorted={actionSortDir('name')}
                  onSort={() => toggleActionSort('name')}
                />
                <TableHead className="w-16">On</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedActions.map((action) => (
                <TableRow key={action.name}>
                  <TableCell>
                    <p className="font-medium">{action.name}</p>
                    <p className="text-xs text-muted-foreground">{action.detail}</p>
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={allowed[action.index] ?? false}
                      onCheckedChange={(checked) =>
                        setAllowed((current) =>
                          current.map((value, cell) => (cell === action.index ? checked : value)),
                        )
                      }
                      aria-label={action.name}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </SectionCard>
        <div className="space-y-4">
          <SectionCard title="Guardrails">
            <ul className="space-y-3">
              {GUARDRAILS.map((label, index) => (
                <li key={label} className="flex items-center justify-between gap-3 text-sm">
                  {label}
                  <Switch
                    checked={guards[index] ?? false}
                    onCheckedChange={(checked) =>
                      setGuards((current) =>
                        current.map((value, cell) => (cell === index ? checked : value)),
                      )
                    }
                    aria-label={label}
                  />
                </li>
              ))}
            </ul>
          </SectionCard>
          <SectionCard title="Recently blocked prompts">
            <ul className="space-y-2">
              {BLOCKED.map((item) => (
                <li key={item.prompt} className="rounded-lg border px-3 py-2">
                  <p className="text-sm font-medium">{item.prompt}</p>
                  <p className="text-xs text-muted-foreground">{item.reason}</p>
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>
      </div>
    </SuperAdminScreen>
  );
}
