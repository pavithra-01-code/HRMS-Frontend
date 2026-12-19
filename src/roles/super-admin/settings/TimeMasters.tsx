import { CalendarDays, Clock3, Plus } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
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

interface LeaveType {
  name: string;
  paid: boolean;
  days: string;
}

const LEAVE: LeaveType[] = [];

const SHIFTS: { name: string; window: string; where: string }[] = [];

/** Leave types, shifts and weekly off for the group. */
export default function TimeMasters() {
  const [types, setTypes] = useState(LEAVE);
  const [typeSearch, setTypeSearch] = useState('');
  const [shiftSearch, setShiftSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [weekend, setWeekend] = useState(true);

  const filteredTypes = types.filter((type) =>
    type.name.toLowerCase().includes(typeSearch.trim().toLowerCase()),
  );
  const {
    sortedRows: sortedTypes,
    toggle: toggleTypeSort,
    sortedDir: typeSortDir,
  } = useClientSort(filteredTypes, (row, columnId) => {
    if (columnId === 'days') return Number.parseFloat(row.days) || 0;
    return row[columnId as keyof LeaveType];
  });

  const filteredShifts = SHIFTS.filter((shift) => {
    const needle = shiftSearch.trim().toLowerCase();
    if (!needle) return true;
    return [shift.name, shift.window, shift.where].some((value) =>
      value.toLowerCase().includes(needle),
    );
  });
  const {
    sortedRows: sortedShifts,
    toggle: toggleShiftSort,
    sortedDir: shiftSortDir,
  } = useClientSort(filteredShifts, (row, columnId) => row[columnId as keyof (typeof SHIFTS)[number]]);

  const submitLeaveType = () => {
    const name = draft.trim();
    if (!name) {
      notify.warning('Name the leave type first');
      return;
    }
    setTypes((current) => [...current, { name, paid: true, days: '0' }]);
    setDraft('');
    setAddOpen(false);
    notify.success(`${name} added`);
  };

  return (
    <SuperAdminScreen
      title="Time Masters"
      description="Leave types, shifts and the weekly off each location follows."
      actions={
        <Button type="button" onClick={() => setAddOpen(true)}>
          <Plus />
          Add leave type
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <SuperAdminStat label="Leave types" value={String(types.length)} icon={CalendarDays} />
        <SuperAdminStat label="Shifts" value={String(SHIFTS.length)} icon={Clock3} tone="info" />
        <SuperAdminStat
          label="Weekly off"
          value={weekend ? 'Sat – Sun' : 'Sun'}
          icon={CalendarDays}
          tone="violet"
        />
      </div>
      <Tabs defaultValue="leave">
        <TabsList>
          <TabsTrigger value="leave">Leave types</TabsTrigger>
          <TabsTrigger value="shifts">Shifts</TabsTrigger>
          <TabsTrigger value="week">Weekly off</TabsTrigger>
        </TabsList>
        <TabsContent value="leave" className="mt-4">
          <SectionCard title="Leave types">
            <DirectoryTableToolbar>
              <DirectoryTableSearch onSearch={setTypeSearch} placeholder="Search leave types" />
            </DirectoryTableToolbar>
            <Table>
              <TableHeader>
                <TableRow>
                  <DirectorySortableHead
                    label="Type"
                    sorted={typeSortDir('name')}
                    onSort={() => toggleTypeSort('name')}
                  />
                  <DirectorySortableHead
                    label="Days / year"
                    sorted={typeSortDir('days')}
                    onSort={() => toggleTypeSort('days')}
                  />
                  <TableHead>Paid</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedTypes.map((type) => (
                  <TableRow key={type.name}>
                    <TableCell className="font-medium">{type.name}</TableCell>
                    <TableCell>{type.days}</TableCell>
                    <TableCell>
                      <StatusBadge
                        label={type.paid ? 'Paid' : 'Unpaid'}
                        tone={type.paid ? 'success' : 'neutral'}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </SectionCard>
        </TabsContent>
        <TabsContent value="shifts" className="mt-4">
          <SectionCard title="Shifts">
            <DirectoryTableToolbar>
              <DirectoryTableSearch onSearch={setShiftSearch} placeholder="Search shifts" />
            </DirectoryTableToolbar>
            <Table>
              <TableHeader>
                <TableRow>
                  <DirectorySortableHead
                    label="Shift"
                    sorted={shiftSortDir('name')}
                    onSort={() => toggleShiftSort('name')}
                  />
                  <DirectorySortableHead
                    label="Hours"
                    sorted={shiftSortDir('window')}
                    onSort={() => toggleShiftSort('window')}
                  />
                  <TableHead>Where</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedShifts.map((shift) => (
                  <TableRow key={shift.name}>
                    <TableCell className="font-medium">{shift.name}</TableCell>
                    <TableCell>{shift.window}</TableCell>
                    <TableCell>{shift.where}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </SectionCard>
        </TabsContent>
        <TabsContent value="week" className="mt-4">
          <SectionCard title="Weekly off">
            <label className="flex items-center justify-between gap-3 text-sm">
              Saturday and Sunday off
              <Switch checked={weekend} onCheckedChange={setWeekend} />
            </label>
            <p className="mt-3 text-sm text-muted-foreground">
              UAE and Singapore keep Friday–Saturday where local law requires it. That override
              lives on the company.
            </p>
          </SectionCard>
        </TabsContent>
      </Tabs>

      <CompactFormSheet
        open={addOpen}
        onOpenChange={(open) => {
          setAddOpen(open);
          if (!open) setDraft('');
        }}
        title="Add leave type"
        description="New types appear in the leave types table. Set quota and paid rules in HR settings when the full module is connected."
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={submitLeaveType}>
              Add leave type
            </Button>
          </>
        }
      >
        <div className="space-y-1.5">
          <Label htmlFor="time-masters-leave-type">Leave type name</Label>
          <Input
            id="time-masters-leave-type"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="e.g. Comp-off"
            autoFocus
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                submitLeaveType();
              }
            }}
          />
        </div>
      </CompactFormSheet>
    </SuperAdminScreen>
  );
}
