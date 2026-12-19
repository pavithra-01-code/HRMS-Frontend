import { Bell, CheckCircle2, Clock3, GitBranch, Pencil, RefreshCw, Send } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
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
import { cn } from '@/utils/cn';

import { SectionCard } from '../components/SectionCard';
import { SuperAdminScreen } from '../components/SuperAdminScreen';
import {
  CanvasToolbar,
  FlowBranchLabel,
  FlowConnector,
  FlowNode,
} from './workflowBuilderUi';

type StepId = 'trigger' | 'tl' | 'condition' | 'manager' | 'hr' | 'notify' | 'update';

const TOOLBAR = [
  { label: 'Approval', icon: CheckCircle2 },
  { label: 'Condition', icon: GitBranch },
  { label: 'Notify', icon: Bell },
  { label: 'Wait / SLA', icon: Clock3 },
  { label: 'Update record', icon: Pencil },
] as const;

const VERSIONS: { id: string; title: string; detail: string; status: string; tone: StatusTone }[] =
  [
    {
      id: 'v3',
      title: 'v3 · draft',
      detail: 'Edited 10 min ago by you',
      status: 'Draft',
      tone: 'warning',
    },
    {
      id: 'v2',
      title: 'v2 · live',
      detail: 'Since Apr 1, 2026 · 1,842 runs',
      status: 'Live',
      tone: 'success',
    },
    { id: 'v1', title: 'v1', detail: 'Jan 2025 – Mar 2026', status: 'Archived', tone: 'neutral' },
  ];

/** SA-5 Workflow builder — reference canvas + properties panel. */
export default function WorkflowBuilder() {
  const [selected, setSelected] = useState<StepId>('manager');
  const [versions, setVersions] = useState(VERSIONS);
  const [teams, setTeams] = useState(true);
  const [comment, setComment] = useState(true);
  const [bulk, setBulk] = useState(false);
  const [skip, setSkip] = useState(true);
  const [published, setPublished] = useState(false);

  return (
    <SuperAdminScreen
      title={published ? 'Leave approval · v3 (live)' : 'Leave approval · v3 (draft)'}
      description="Drag steps onto the canvas. Approvers are resolved from the reporting line when a request is made."
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              notify.success('Test run passed', 'Sample leave of 4 days reached HR review.')
            }
          >
            <RefreshCw aria-hidden />
            Test run
          </Button>
          <Button
            type="button"
            disabled={published}
            onClick={() => {
              setPublished(true);
              setVersions((current) =>
                current.map((version) => {
                  if (version.id === 'v3')
                    return {
                      ...version,
                      title: 'v3 · live',
                      status: 'Live',
                      tone: 'success',
                      detail: 'Published just now',
                    };
                  if (version.id === 'v2')
                    return {
                      ...version,
                      title: 'v2',
                      status: 'Archived',
                      tone: 'neutral',
                      detail: 'Replaced by v3',
                    };
                  return version;
                }),
              );
              notify.success('v3 published', 'New leave requests use this version.');
            }}
          >
            <Send aria-hidden />
            Publish v3
          </Button>
        </>
      }
    >
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(18rem,22rem)] xl:items-start">
        <div className="min-w-0 overflow-hidden rounded-xl border bg-card shadow-sm">
          <CanvasToolbar items={TOOLBAR} />
          <div className="min-h-[32rem] bg-muted/25 px-4 py-8 sm:px-8">
            <div className="mx-auto flex max-w-2xl flex-col">
              <FlowNode
                title="Trigger"
                detail="Leave request submitted"
                selected={selected === 'trigger'}
                onClick={() => setSelected('trigger')}
              />
              <FlowConnector />
              <FlowNode
                title="Team Lead approves"
                detail="Reporting manager · L1"
                badge="48h"
                selected={selected === 'tl'}
                onClick={() => setSelected('tl')}
              />
              <FlowConnector />
              <FlowNode
                title="Condition"
                detail="Days > 3 OR loss-of-pay"
                selected={selected === 'condition'}
                onClick={() => setSelected('condition')}
              />
              <FlowConnector />
              <div className="relative grid grid-cols-2 gap-6 pt-1">
                <div
                  className="pointer-events-none absolute left-1/2 top-0 hidden h-4 w-px -translate-x-1/2 bg-border sm:block"
                  aria-hidden
                />
                <div className="space-y-2">
                  <FlowBranchLabel>Yes</FlowBranchLabel>
                  <FlowNode
                    title="Manager approves"
                    detail="TL’s manager · L2"
                    badge="48h"
                    selected={selected === 'manager'}
                    onClick={() => setSelected('manager')}
                  />
                  <FlowConnector />
                  <FlowNode
                    title="HR review"
                    detail="Only if loss-of-pay"
                    selected={selected === 'hr'}
                    onClick={() => setSelected('hr')}
                  />
                </div>
                <div className="space-y-2">
                  <FlowBranchLabel>No</FlowBranchLabel>
                  <FlowNode
                    title="Notify employee"
                    detail="Approved after TL"
                    selected={selected === 'notify'}
                    onClick={() => setSelected('notify')}
                  />
                </div>
              </div>
              <FlowConnector className="pt-2" />
              <FlowNode
                title="Update leave & payroll"
                detail="Balance, calendar, LOP"
                selected={selected === 'update'}
                onClick={() => setSelected('update')}
              />
            </div>
          </div>
        </div>

        <aside className="space-y-5">
          <SectionCard
            title={
              selected === 'manager'
                ? 'Step · Manager approves'
                : selected === 'tl'
                  ? 'Step · Team Lead approves'
                  : 'Step properties'
            }
            description="Approval step"
          >
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>Approver</Label>
                <Select defaultValue="manager">
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manager">Manager of the Team Lead</SelectItem>
                    <SelectItem value="hr">HR Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>If approver is on leave</Label>
                <Select defaultValue="delegate">
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="delegate">Use active delegation</SelectItem>
                    <SelectItem value="skip">Skip the step</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>SLA</Label>
                  <Select defaultValue="48">
                    <SelectTrigger className="h-10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="48">48 hours</SelectItem>
                      <SelectItem value="24">24 hours</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Then escalate to</Label>
                  <Select defaultValue="hr">
                    <SelectTrigger className="h-10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hr">HR Admin</SelectItem>
                      <SelectItem value="sa">Super Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {(
                [
                  { label: 'Allow approve from Teams / email', checked: teams, onChange: setTeams },
                  { label: 'Require comment on reject', checked: comment, onChange: setComment },
                  { label: 'Allow bulk approve', checked: bulk, onChange: setBulk },
                  { label: 'Skip if requester is the approver', checked: skip, onChange: setSkip },
                ] as const
              ).map((item) => (
                <label
                  key={item.label}
                  className="flex items-center justify-between gap-3 border-t pt-3 text-sm first:border-t-0 first:pt-0"
                >
                  <span className="leading-snug">{item.label}</span>
                  <Switch checked={item.checked} onCheckedChange={item.onChange} />
                </label>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Versions">
            <ul className="space-y-2">
              {versions.map((version) => (
                <li
                  key={version.id}
                  className={cn(
                    'flex items-center gap-3 rounded-lg border px-3 py-2.5',
                    version.id === 'v3' && 'border-primary/25 bg-primary/5',
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{version.title}</p>
                    <p className="text-xs text-muted-foreground">{version.detail}</p>
                  </div>
                  <StatusBadge label={version.status} tone={version.tone} />
                </li>
              ))}
            </ul>
          </SectionCard>
        </aside>
      </div>
    </SuperAdminScreen>
  );
}
