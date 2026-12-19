import { Clock3, Plus, Scale, ShieldAlert, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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

interface Rule {
  name: string;
  keep: string;
  note: string;
  tone: StatusTone;
  status: string;
}

const RULES: Rule[] = [];

const REQUESTS: { kind: string; name: string; age: string }[] = [];

const PURGE: { when: string; what: string; result: string }[] = [];

/** SA-8 Data retention and privacy requests. */
export default function DataRetentionAndPrivacy() {
  const [rules, setRules] = useState(RULES);
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState(REQUESTS);
  const [ruleSearch, setRuleSearch] = useState('');
  const [logSearch, setLogSearch] = useState('');

  const filteredRules = rules.filter((rule) =>
    rule.name.toLowerCase().includes(ruleSearch.trim().toLowerCase()),
  );
  const {
    sortedRows: sortedRules,
    toggle: toggleRuleSort,
    sortedDir: ruleSortDir,
  } = useClientSort(filteredRules, (row, columnId) => row[columnId as keyof Rule]);

  const filteredPurge = PURGE.filter((row) => {
    const needle = logSearch.trim().toLowerCase();
    if (!needle) return true;
    return [row.when, row.what, row.result].some((value) => value.toLowerCase().includes(needle));
  });
  const {
    sortedRows: sortedPurge,
    toggle: togglePurgeSort,
    sortedDir: purgeSortDir,
  } = useClientSort(filteredPurge, (row, columnId) => row[columnId as keyof (typeof PURGE)[number]]);

  return (
    <SuperAdminScreen
      title="Data retention & privacy requests"
      description="How long each record is kept, and the requests people have made to see or erase their data."
      actions={
        <Button
          type="button"
          onClick={() => {
            const name = draft.trim() || 'New retention rule';
            setRules((current) => [
              ...current,
              { name, keep: '1 year', note: 'Added locally', status: 'Active', tone: 'success' },
            ]);
            setDraft('');
            notify.success('Rule added');
          }}
        >
          <Plus />
          Add rule
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SuperAdminStat
          label="Open requests"
          value={String(open.length)}
          footnote="Needs a decision"
          icon={Scale}
          tone="warning"
        />
        <SuperAdminStat
          label="Avg time to close"
          value="6 days"
          footnote="Last 90 days"
          icon={Clock3}
        />
        <SuperAdminStat
          label="Due for purge"
          value="1,240"
          footnote="Records past retention"
          icon={Trash2}
          tone="danger"
        />
        <SuperAdminStat
          label="Legal holds"
          value="2"
          footnote="Excluded from purge"
          icon={ShieldAlert}
          tone="info"
        />
      </div>
      <Input
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder="Name for the next rule"
        className="max-w-sm"
        aria-label="New rule name"
      />
      <Tabs defaultValue="rules">
        <TabsList>
          <TabsTrigger value="rules">Retention rules · {rules.length}</TabsTrigger>
          <TabsTrigger value="requests">Privacy requests · {open.length}</TabsTrigger>
          <TabsTrigger value="log">Purge log</TabsTrigger>
        </TabsList>
        <TabsContent value="rules" className="mt-4">
          <SectionCard title="Retention rules">
            <DirectoryTableToolbar>
              <DirectoryTableSearch onSearch={setRuleSearch} placeholder="Search rules" />
            </DirectoryTableToolbar>
            <Table>
              <TableHeader>
                <TableRow>
                  <DirectorySortableHead
                    label="Record"
                    sorted={ruleSortDir('name')}
                    onSort={() => toggleRuleSort('name')}
                  />
                  <DirectorySortableHead
                    label="Keep"
                    sorted={ruleSortDir('keep')}
                    onSort={() => toggleRuleSort('keep')}
                  />
                  <TableHead>Note</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedRules.map((rule) => (
                  <TableRow key={rule.name}>
                    <TableCell className="font-medium">{rule.name}</TableCell>
                    <TableCell>{rule.keep}</TableCell>
                    <TableCell>{rule.note}</TableCell>
                    <TableCell>
                      <StatusBadge label={rule.status} tone={rule.tone} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </SectionCard>
        </TabsContent>
        <TabsContent value="requests" className="mt-4">
          <div className="grid gap-4 md:grid-cols-3">
            {open.map((request) => (
              <SectionCard key={request.kind} title={request.kind} description={request.name}>
                <p className="mb-3 text-sm text-muted-foreground">{request.age}</p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setOpen((current) => current.filter((item) => item.kind !== request.kind));
                    notify.success(`${request.kind} closed`);
                  }}
                >
                  Open
                </Button>
              </SectionCard>
            ))}
            {open.length === 0 && (
              <p className="text-sm text-muted-foreground">No open requests.</p>
            )}
          </div>
        </TabsContent>
        <TabsContent value="log" className="mt-4">
          <SectionCard title="Purge log">
            <DirectoryTableToolbar>
              <DirectoryTableSearch onSearch={setLogSearch} placeholder="Search purge log" />
            </DirectoryTableToolbar>
            <Table>
              <TableHeader>
                <TableRow>
                  <DirectorySortableHead
                    label="When"
                    sorted={purgeSortDir('when')}
                    onSort={() => togglePurgeSort('when')}
                  />
                  <DirectorySortableHead
                    label="What"
                    sorted={purgeSortDir('what')}
                    onSort={() => togglePurgeSort('what')}
                  />
                  <TableHead>Result</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedPurge.map((row) => (
                  <TableRow key={row.what}>
                    <TableCell>{row.when}</TableCell>
                    <TableCell>{row.what}</TableCell>
                    <TableCell>
                      <StatusBadge
                        label={row.result}
                        tone={row.result === 'Skipped' ? 'warning' : 'success'}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </SectionCard>
        </TabsContent>
      </Tabs>
    </SuperAdminScreen>
  );
}
