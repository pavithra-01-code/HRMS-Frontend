import { Blocks, IndianRupee, ListPlus, Plus, Puzzle } from 'lucide-react';
import { useCallback, useState } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';

import { AddOnMarketplace } from '../components/addOns/AddOnMarketplace';
import { CustomFieldsCard } from '../components/addOns/CustomFieldsCard';
import { CustomModulesTable } from '../components/addOns/CustomModulesTable';
import { NewCustomModuleDialog } from '../components/addOns/NewCustomModuleDialog';
import { type AddOnTab } from '../constants/addOns.constants';
import { CUSTOMIZATION_ROUTES } from '../constants/customization.constants';
import {
  useAddOnsOverview,
  useInstallAddOn,
  usePublishCustomModule,
  useToggleAddOn,
  useUninstallAddOn,
} from '../hooks/useAddOns';
import type { AddOn, CustomModule } from '../types/addOns.types';
import { totalMonthlyCost } from '../utils/addOns';

/** SA-16: the add-on marketplace for this tenant, plus modules and fields it built itself. */
export default function AddOnsPage() {
  const title = useNavItemLabel(CUSTOMIZATION_ROUTES.addOns, 'Add-ons & Custom Modules');
  usePageTitle(title);

  const format = useFormatters();
  const { can } = usePermission();
  const canManage = can(PERMISSIONS.CUSTOMIZATION.MANAGE_ADDONS);
  const overview = useAddOnsOverview();
  const install = useInstallAddOn();
  const uninstall = useUninstallAddOn();
  const toggle = useToggleAddOn();
  const publishModule = usePublishCustomModule();
  const [tab, setTab] = useState<AddOnTab>('MARKETPLACE');
  const [installing, setInstalling] = useState<AddOn | null>(null);
  const [removing, setRemoving] = useState<AddOn | null>(null);
  const [creating, setCreating] = useState(false);

  const addOns = overview.data?.addOns ?? [];
  const modules = overview.data?.customModules ?? [];
  const fields = overview.data?.customFields ?? [];
  const employees = overview.data?.billableEmployees ?? 0;
  const installed = addOns.filter((addOn) => addOn.installed);
  const switchedOff = installed.filter((addOn) => !addOn.enabled).length;
  const monthly = totalMonthlyCost(addOns, employees);
  const published = modules.filter((module) => module.status === 'PUBLISHED').length;
  const fieldCount = fields.reduce((total, entity) => total + entity.fieldCount, 0);
  const requiredCount = fields.reduce((total, entity) => total + entity.requiredCount, 0);

  const onToggle = useCallback((addOn: AddOn) => toggle.mutate(addOn), [toggle]);
  const onToggleModule = useCallback(
    (module: CustomModule) => publishModule.mutate(module),
    [publishModule],
  );

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Extend the product with Aetram and partner add-ons, or build modules for processes unique to you."
        actions={
          tab === 'CUSTOM' &&
          canManage && (
            <Button onClick={() => setCreating(true)}>
              <Plus aria-hidden />
              New custom module
            </Button>
          )
        }
      />

      <StatGrid>
        <KpiCard
          label="Installed add-ons"
          value={String(installed.length)}
          suffix={`of ${addOns.length}`}
          icon={Puzzle}
          tone="primary"
          footnote={switchedOff ? `${switchedOff} switched off, not billed` : 'All switched on'}
        />
        <KpiCard
          label="Monthly add-on cost"
          value={format.compactCurrency(monthly)}
          icon={IndianRupee}
          tone="success"
          footnote={`${format.number(employees)} active employees billed`}
        />
        <KpiCard
          label="Custom modules published"
          value={String(published)}
          suffix={`of ${modules.length}`}
          icon={Blocks}
          tone="violet"
          footnote={`${modules.length - published} in draft`}
        />
        <KpiCard
          label="Custom fields"
          value={String(fieldCount)}
          icon={ListPlus}
          tone="info"
          footnote={`${requiredCount} required across ${fields.length} record types`}
        />
      </StatGrid>

      <QueryState query={overview} loading={<LoadingState rows={6} />}>
        {(loaded) => (
          <Tabs value={tab} onValueChange={(value) => setTab(value as AddOnTab)}>
            <TabsList>
              <TabsTrigger value="MARKETPLACE">Marketplace {loaded.addOns.length}</TabsTrigger>
              <TabsTrigger value="CUSTOM">Custom modules {loaded.customModules.length}</TabsTrigger>
            </TabsList>
            <TabsContent value="MARKETPLACE" className="mt-4">
              <AddOnMarketplace
                addOns={loaded.addOns}
                canManage={canManage}
                togglingId={toggle.isPending ? toggle.variables?.id : undefined}
                onInstall={setInstalling}
                onUninstall={setRemoving}
                onToggle={onToggle}
              />
            </TabsContent>
            <TabsContent value="CUSTOM" className="mt-4">
              <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
                <CustomModulesTable
                  modules={loaded.customModules}
                  onToggleStatus={onToggleModule}
                />
                <CustomFieldsCard fields={loaded.customFields} />
              </div>
            </TabsContent>
          </Tabs>
        )}
      </QueryState>

      <ConfirmDialog
        open={installing !== null}
        onOpenChange={(open) => !open && setInstalling(null)}
        title={installing ? `Install ${installing.name}?` : 'Install add-on?'}
        description={
          installing &&
          `Adds ${format.currency(installing.pricePerEmployee * employees)} a month (${format.currency(installing.pricePerEmployee)} × ${format.number(employees)} employees) from the next invoice. It is switched on straight away for people with access.`
        }
        confirmLabel="Install"
        onConfirm={() => installing && install.mutateAsync(installing)}
      />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={removing ? `Uninstall ${removing.name}?` : 'Uninstall add-on?'}
        description={
          removing &&
          `${removing.name} disappears for everyone and billing stops at the end of this cycle. Its data is kept for 30 days in case you reinstall.`
        }
        confirmLabel="Uninstall"
        destructive
        onConfirm={() => removing && uninstall.mutateAsync(removing)}
      />
      <NewCustomModuleDialog open={creating} onOpenChange={setCreating} />
    </PageTransition>
  );
}
