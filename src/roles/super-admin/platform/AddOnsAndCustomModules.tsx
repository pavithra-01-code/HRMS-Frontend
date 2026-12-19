import { Mail, Pencil, Plus, Send, Wallet, type LucideIcon } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { notify } from '@/services/notification/toast.service';

import { SectionCard } from '../components/SectionCard';
import { SuperAdminScreen } from '../components/SuperAdminScreen';
import { SuperAdminStat } from '../components/SuperAdminStat';

interface Addon {
  name: string;
  detail: string;
  price: string;
  installed: boolean;
  icon: LucideIcon;
}

const INITIAL: Addon[] = [];

const MODULES: { name: string; detail: string; status: string; tone: StatusTone }[] = [
  {
    name: 'Travel request',
    detail: 'Form → TL → Finance approval → booking · 3 forms',
    status: 'Live',
    tone: 'success',
  },
  {
    name: 'Work-from-anywhere (30 days/yr)',
    detail: 'Location + tax check · uses Workflow Builder',
    status: 'Live',
    tone: 'success',
  },
  {
    name: 'Lab equipment booking',
    detail: 'Calendar + approvals · Aetram Labs only',
    status: 'Draft',
    tone: 'warning',
  },
];

const FIELDS = [
  { name: 'T-shirt size', detail: 'Employee profile · dropdown · Self' },
  { name: 'Blood group', detail: 'Employee profile · dropdown · HR' },
  { name: 'Client project code', detail: 'Timesheet · text · TL' },
  { name: 'Visa expiry', detail: 'Documents · date · HR · reminder 30 d' },
];

/** SA-16 Add-ons and custom modules. */
export default function AddOnsAndCustomModules() {
  const [addons, setAddons] = useState(INITIAL);
  const [modules, setModules] = useState(MODULES);
  const [fields, setFields] = useState(FIELDS);
  const installed = addons.filter((item) => item.installed);

  function toggle(name: string, on: boolean) {
    setAddons((current) =>
      current.map((item) => (item.name === name ? { ...item, installed: on } : item)),
    );
    notify.success(on ? `${name} enabled` : `${name} disabled`);
  }

  return (
    <SuperAdminScreen
      title="Add-ons & custom modules"
      description="Switch on extra capabilities, or build your own fields, forms and modules without code."
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => notify.info('Request sent to the Aetram account team')}
          >
            <Mail />
            Request an add-on
          </Button>
          <Button
            type="button"
            onClick={() => {
              setModules((current) => [
                ...current,
                {
                  name: 'Untitled module',
                  detail: 'Form only · not published',
                  status: 'Draft',
                  tone: 'warning',
                },
              ]);
              notify.success('Custom module draft created');
            }}
          >
            <Plus />
            Build custom module
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SuperAdminStat
          label="Installed"
          value={String(installed.length)}
          footnote="of 16 add-ons"
          icon={Send}
          tone="success"
        />
        <SuperAdminStat
          label="Custom modules"
          value={String(modules.length)}
          footnote="Built by your team"
          icon={Pencil}
        />
        <SuperAdminStat
          label="Custom fields"
          value={String(20 + fields.length)}
          footnote="Across 6 modules"
          icon={Pencil}
          tone="violet"
        />
        <SuperAdminStat
          label="Add-on cost"
          value="₹ 24,000 / mo"
          footnote="Billed with plan"
          icon={Wallet}
          tone="info"
        />
      </div>
      <Tabs defaultValue="market">
        <TabsList>
          <TabsTrigger value="market">Marketplace · {addons.length}</TabsTrigger>
          <TabsTrigger value="installed">Installed · {installed.length}</TabsTrigger>
          <TabsTrigger value="builder">Custom builder</TabsTrigger>
        </TabsList>
        <TabsContent value="market" className="mt-4">
          <AddonGrid addons={addons} onToggle={toggle} />
        </TabsContent>
        <TabsContent value="installed" className="mt-4">
          <AddonGrid addons={installed} onToggle={toggle} />
        </TabsContent>
        <TabsContent value="builder" className="mt-4">
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,1fr)]">
            <SectionCard title="Custom modules" description="No-code · forms + workflow + reports">
              <ul className="space-y-2">
                {modules.map((item) => (
                  <li
                    key={item.name}
                    className="flex items-center gap-3 rounded-lg border px-3 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">{item.detail}</p>
                    </div>
                    <StatusBadge label={item.status} tone={item.tone} />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      title="Edit"
                      aria-label={`Edit ${item.name}`}
                      onClick={() => notify.info(`Editing ${item.name}`)}
                    >
                      <Pencil />
                    </Button>
                  </li>
                ))}
              </ul>
            </SectionCard>
            <SectionCard title="Custom fields" description="Add fields to any module">
              <ul className="space-y-2">
                {fields.map((field) => (
                  <li
                    key={field.name}
                    className="flex items-center gap-3 rounded-lg border px-3 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{field.name}</p>
                      <p className="text-xs text-muted-foreground">{field.detail}</p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Edit ${field.name}`}
                      onClick={() => notify.info(`Editing ${field.name}`)}
                    >
                      <Pencil />
                    </Button>
                  </li>
                ))}
              </ul>
              <Button
                type="button"
                variant="outline"
                className="mt-3"
                onClick={() => {
                  setFields((current) => [
                    ...current,
                    { name: 'New field', detail: 'Employee profile · text · HR' },
                  ]);
                  notify.success('Field added');
                }}
              >
                <Plus />
                Add custom field
              </Button>
            </SectionCard>
          </div>
        </TabsContent>
      </Tabs>
    </SuperAdminScreen>
  );
}

function AddonGrid({
  addons,
  onToggle,
}: {
  addons: Addon[];
  onToggle: (name: string, on: boolean) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {addons.map((addon) => {
        const Icon = addon.icon;
        return (
          <Card key={addon.name}>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary/12 text-primary">
                  <Icon className="size-4" aria-hidden />
                </span>
                <Switch
                  checked={addon.installed}
                  onCheckedChange={(checked) => onToggle(addon.name, checked)}
                  aria-label={addon.name}
                />
              </div>
              <p className="font-medium">{addon.name}</p>
              <p className="text-xs text-muted-foreground">{addon.detail}</p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">{addon.price}</span>
                <StatusBadge
                  label={addon.installed ? 'Installed' : 'Available'}
                  tone={addon.installed ? 'success' : 'neutral'}
                />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
