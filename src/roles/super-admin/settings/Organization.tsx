import { Building2, CalendarDays, Layers3, Save } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { notify } from '@/services/notification/toast.service';

import { SectionCard } from '../components/SectionCard';
import { SuperAdminScreen } from '../components/SuperAdminScreen';
import { SuperAdminStat } from '../components/SuperAdminStat';

const DEPARTMENTS = ['Engineering', 'Finance', 'People', 'Sales', 'Operations'];

/** Group organization settings. HR keeps the organization settings page. */
export default function Organization() {
  const [legalName, setLegalName] = useState('Aetram Group');
  const [fiscal, setFiscal] = useState('apr');
  const [weekStart, setWeekStart] = useState('mon');
  const [active, setActive] = useState([true, true, true, true, true]);

  return (
    <SuperAdminScreen
      title="Organization"
      description="The group name, fiscal year and which departments are in use. Saving stays on this page."
      actions={
        <Button type="button" onClick={() => notify.success('Organization settings saved')}>
          <Save />
          Save
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <SuperAdminStat label="Companies" value="—" footnote="Set from Organisation" icon={Building2} />
        <SuperAdminStat
          label="Departments"
          value={String(active.filter(Boolean).length)}
          icon={Layers3}
          tone="violet"
        />
        <SuperAdminStat
          label="Fiscal year"
          value={fiscal === 'apr' ? 'Apr – Mar' : 'Jan – Dec'}
          icon={CalendarDays}
          tone="info"
        />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="Group">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="legal-name">Legal name</Label>
              <Input
                id="legal-name"
                value={legalName}
                onChange={(event) => setLegalName(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Fiscal year</Label>
              <Select value={fiscal} onValueChange={setFiscal}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="apr">April to March</SelectItem>
                  <SelectItem value="jan">January to December</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Week starts</Label>
              <Select value={weekStart} onValueChange={setWeekStart}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mon">Monday</SelectItem>
                  <SelectItem value="sun">Sunday</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </SectionCard>
        <SectionCard
          title="Departments"
          description="Turn off a department to hide it from new positions"
        >
          <ul className="space-y-3">
            {DEPARTMENTS.map((department, index) => (
              <li key={department} className="flex items-center justify-between gap-3 text-sm">
                {department}
                <Switch
                  checked={active[index] ?? false}
                  onCheckedChange={(checked) =>
                    setActive((current) =>
                      current.map((value, cell) => (cell === index ? checked : value)),
                    )
                  }
                  aria-label={department}
                />
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </SuperAdminScreen>
  );
}
