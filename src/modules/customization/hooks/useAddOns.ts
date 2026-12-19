import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { customizationKeys, customizationQueries } from '../queries/customization.queries';
import { addOnsService } from '../services/customization.service';
import type { AddOn, CustomModule, NewCustomModulePayload } from '../types/addOns.types';

export function useAddOnsOverview() {
  return useQuery(customizationQueries.addOns());
}

function useInvalidateAddOns() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: customizationKeys.addOns() });
}

export function useInstallAddOn() {
  const invalidate = useInvalidateAddOns();
  return useApiMutation<AddOn, AddOn>({
    mutationFn: (addOn) => addOnsService.install(addOn.id),
    successMessage: (addOn) => `${addOn.name} installed and switched on`,
    errorTitle: 'Could not install the add-on',
    onSuccess: invalidate,
  });
}

export function useUninstallAddOn() {
  const invalidate = useInvalidateAddOns();
  return useApiMutation<AddOn, AddOn>({
    mutationFn: (addOn) => addOnsService.uninstall(addOn.id),
    successMessage: (addOn) => `${addOn.name} uninstalled`,
    errorTitle: 'Could not uninstall the add-on',
    onSuccess: invalidate,
  });
}

export function useToggleAddOn() {
  const invalidate = useInvalidateAddOns();
  return useApiMutation<AddOn, AddOn>({
    mutationFn: (addOn) => addOnsService.toggle(addOn.id, { enabled: !addOn.enabled }),
    successMessage: (addOn) =>
      addOn.enabled ? `${addOn.name} switched on` : `${addOn.name} switched off`,
    errorTitle: 'Could not update the add-on',
    onSuccess: invalidate,
  });
}

export function useCreateCustomModule() {
  const invalidate = useInvalidateAddOns();
  return useApiMutation<CustomModule, NewCustomModulePayload>({
    mutationFn: addOnsService.createModule,
    successMessage: (module) => `${module.name} created as a draft`,
    errorTitle: 'Could not create the module',
    onSuccess: invalidate,
  });
}

export function usePublishCustomModule() {
  const invalidate = useInvalidateAddOns();
  return useApiMutation<CustomModule, CustomModule>({
    mutationFn: (module) =>
      addOnsService.setModuleStatus(module.id, {
        status: module.status === 'DRAFT' ? 'PUBLISHED' : 'DRAFT',
      }),
    successMessage: (module) =>
      module.status === 'PUBLISHED'
        ? `${module.name} v${module.version} published`
        : `${module.name} moved back to draft`,
    errorTitle: 'Could not update the module',
    onSuccess: invalidate,
  });
}
