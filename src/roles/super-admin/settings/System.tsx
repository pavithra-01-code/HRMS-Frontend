import { BellRing, DatabaseBackup, Globe2, Save, ShieldCheck } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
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

/** Tenant defaults. This is not the system health page. */
export default function System() {
  const [timezone, setTimezone] = useState('asia-kolkata');
  const [mfa, setMfa] = useState(true);
  const [idle, setIdle] = useState('30');
  const [email, setEmail] = useState(true);
  const [teams, setTeams] = useState(true);
  const [backup, setBackup] = useState(true);

  return (
    <SuperAdminScreen
      title="System"
      description="Regional defaults, sign-in security, notifications and backups for the whole tenant."
      actions={
        <Button type="button" onClick={() => notify.success('System settings saved')}>
          <Save />
          Save
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SuperAdminStat
          label="Timezone"
          value={timezone === 'asia-kolkata' ? 'IST' : timezone === 'asia-dubai' ? 'GST' : timezone === 'asia-singapore' ? 'SGT' : 'GMT'}
          footnote={
            timezone === 'asia-kolkata'
              ? 'Asia/Kolkata'
              : timezone === 'asia-dubai'
                ? 'Asia/Dubai'
                : timezone === 'asia-singapore'
                  ? 'Asia/Singapore'
                  : 'Europe/London'
          }
          icon={Globe2}
        />
        <SuperAdminStat
          label="Admin MFA"
          value={mfa ? 'Required' : 'Optional'}
          icon={ShieldCheck}
          tone={mfa ? 'success' : 'warning'}
        />
        <SuperAdminStat
          label="Channels"
          value={`${Number(email) + Number(teams)} of 2`}
          footnote={[email && 'Email', teams && 'Teams'].filter(Boolean).join(' · ') || 'None'}
          icon={BellRing}
          tone="info"
        />
        <SuperAdminStat
          label="Backup"
          value={backup ? 'Nightly' : 'Off'}
          icon={DatabaseBackup}
          tone="violet"
        />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="General">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Timezone</Label>
              <Select value={timezone} onValueChange={setTimezone}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="asia-kolkata">Asia/Kolkata</SelectItem>
                  <SelectItem value="asia-dubai">Asia/Dubai</SelectItem>
                  <SelectItem value="asia-singapore">Asia/Singapore</SelectItem>
                  <SelectItem value="europe-london">Europe/London</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Idle sign-out</Label>
              <Select value={idle} onValueChange={setIdle}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="15">15 minutes</SelectItem>
                  <SelectItem value="30">30 minutes</SelectItem>
                  <SelectItem value="60">60 minutes</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </SectionCard>
        <SectionCard title="Security and delivery">
          <ul className="space-y-3 text-sm">
            <li className="flex items-center justify-between gap-3">
              Require MFA for admins
              <Switch checked={mfa} onCheckedChange={setMfa} aria-label="Require MFA" />
            </li>
            <li className="flex items-center justify-between gap-3">
              Email notifications
              <Switch checked={email} onCheckedChange={setEmail} aria-label="Email notifications" />
            </li>
            <li className="flex items-center justify-between gap-3">
              Teams notifications
              <Switch checked={teams} onCheckedChange={setTeams} aria-label="Teams notifications" />
            </li>
            <li className="flex items-center justify-between gap-3">
              Nightly backup
              <Switch checked={backup} onCheckedChange={setBackup} aria-label="Nightly backup" />
            </li>
          </ul>
        </SectionCard>
      </div>
    </SuperAdminScreen>
  );
}
