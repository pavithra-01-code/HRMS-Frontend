import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DirectorySortableHead,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  useClientSort,
} from '@/components/tables/directoryTable';
import { notify } from '@/services/notification/toast.service';

import { SectionCard } from '../components/SectionCard';
import { SuperAdminScreen } from '../components/SuperAdminScreen';

const FIELDS = ['Company', 'Leave type', 'Liability', 'Headcount', 'Average days'] as const;

const PREVIEW: {
  company: string;
  type: string;
  liability: string;
  people: string;
  days: string;
}[] = [];

/** SA-13 Report builder. */
export default function ReportBuilder() {
  const [fields, setFields] = useState<string[]>([...FIELDS]);
  const [saved, setSaved] = useState(false);

  const {
    sortedRows: previewRows,
    toggle: togglePreviewSort,
    sortedDir,
  } = useClientSort(PREVIEW, (row, columnId) => {
    if (columnId === 'company') return row.company;
    if (columnId === 'type') return row.type;
    if (columnId === 'liability') return row.liability;
    if (columnId === 'people') return row.people;
    return row.days;
  });

  function toggle(field: string, checked: boolean) {
    setFields((current) =>
      checked ? [...current, field] : current.filter((item) => item !== field),
    );
  }

  return (
    <SuperAdminScreen
      title="Report builder · Leave liability by company"
      description="Pick fields, then preview the grouped result. Saving stays on this page."
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => notify.success('Scheduled', 'First Monday of each month, 8:00 AM IST.')}
          >
            Schedule
          </Button>
          <Button
            type="button"
            onClick={() => {
              setSaved(true);
              notify.success('Report saved');
            }}
          >
            Save report
          </Button>
        </>
      }
    >
      <div className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)]">
        <SectionCard title="Fields">
          <ul className="space-y-3">
            {FIELDS.map((field) => (
              <li key={field} className="flex items-center gap-2 text-sm">
                <Checkbox
                  id={field}
                  checked={fields.includes(field)}
                  onCheckedChange={(checked) => toggle(field, checked === true)}
                />
                <Label htmlFor={field}>{field}</Label>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <Label>Group by</Label>
              <Select defaultValue="company">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="company">Company</SelectItem>
                  <SelectItem value="type">Leave type</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Filter</Label>
              <Select defaultValue="active">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active employees</SelectItem>
                  <SelectItem value="all">Everyone</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Sort</Label>
              <Select defaultValue="liability">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="liability">Liability, high to low</SelectItem>
                  <SelectItem value="name">Company name</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </SectionCard>
        <div className="space-y-4">
          <SectionCard title="Preview" description={saved ? 'Saved locally' : 'Unsaved draft'}>
            <Table>
              <TableHeader>
                <TableRow>
                  {fields.includes('Company') && (
                    <DirectorySortableHead
                      label="Company"
                      sorted={sortedDir('company')}
                      onSort={() => togglePreviewSort('company')}
                    />
                  )}
                  {fields.includes('Leave type') && (
                    <DirectorySortableHead
                      label="Leave type"
                      sorted={sortedDir('type')}
                      onSort={() => togglePreviewSort('type')}
                    />
                  )}
                  {fields.includes('Liability') && (
                    <DirectorySortableHead
                      label="Liability"
                      sorted={sortedDir('liability')}
                      onSort={() => togglePreviewSort('liability')}
                    />
                  )}
                  {fields.includes('Headcount') && (
                    <DirectorySortableHead
                      label="Headcount"
                      sorted={sortedDir('people')}
                      onSort={() => togglePreviewSort('people')}
                    />
                  )}
                  {fields.includes('Average days') && (
                    <DirectorySortableHead
                      label="Average days"
                      sorted={sortedDir('days')}
                      onSort={() => togglePreviewSort('days')}
                    />
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {previewRows.map((row) => (
                  <TableRow key={row.company}>
                    {fields.includes('Company') && (
                      <TableCell className="font-medium">{row.company}</TableCell>
                    )}
                    {fields.includes('Leave type') && <TableCell>{row.type}</TableCell>}
                    {fields.includes('Liability') && <TableCell>{row.liability}</TableCell>}
                    {fields.includes('Headcount') && <TableCell>{row.people}</TableCell>}
                    {fields.includes('Average days') && <TableCell>{row.days}</TableCell>}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </SectionCard>
          <SectionCard title="Schedule" description="Email the Super Admin list">
            <p className="text-sm text-muted-foreground">
              Monthly, first Monday, 8:00 AM IST. Format PDF and Excel. Recipients stay inside
              Aetram Group.
            </p>
          </SectionCard>
        </div>
      </div>
    </SuperAdminScreen>
  );
}
