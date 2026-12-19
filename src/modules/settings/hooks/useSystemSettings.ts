import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { settingsKeys, settingsQueries } from '../queries/settings.queries';
import { settingsService } from '../services/settings.service';
import type {
  BackupPayload,
  BackupSettings,
  DataExport,
  GeneralSettings,
  NotificationSettings,
  NotificationsPayload,
  SecurityPayload,
  SecuritySettings,
  SettingsStamp,
} from '../types/system.types';

export function useSystemSettings() {
  return useQuery(settingsQueries.system());
}

function useInvalidateSystem() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: settingsKeys.system() });
}

export function useSaveGeneral() {
  const invalidate = useInvalidateSystem();
  return useApiMutation<GeneralSettings & SettingsStamp, GeneralSettings>({
    mutationFn: settingsService.updateGeneral,
    successMessage: 'Regional settings saved',
    errorTitle: 'Could not save the general settings',
    onSuccess: invalidate,
  });
}

export function useSaveSecurity() {
  const invalidate = useInvalidateSystem();
  return useApiMutation<SecuritySettings & SettingsStamp, SecurityPayload>({
    mutationFn: settingsService.updateSecurity,
    successMessage: 'Security policy saved; it applies at each user’s next sign-in',
    errorTitle: 'Could not save the security policy',
    onSuccess: invalidate,
  });
}

export function useSaveNotifications() {
  const invalidate = useInvalidateSystem();
  return useApiMutation<NotificationSettings & SettingsStamp, NotificationsPayload>({
    mutationFn: settingsService.updateNotifications,
    successMessage: 'Notification settings saved',
    errorTitle: 'Could not save the notification settings',
    onSuccess: invalidate,
  });
}

export function useSaveBackups() {
  const invalidate = useInvalidateSystem();
  return useApiMutation<BackupSettings & SettingsStamp, BackupPayload>({
    mutationFn: settingsService.updateBackups,
    successMessage: 'Backup schedule saved',
    errorTitle: 'Could not save the backup schedule',
    onSuccess: invalidate,
  });
}

export function useRequestExport() {
  const invalidate = useInvalidateSystem();
  return useApiMutation<DataExport, undefined>({
    mutationFn: () => settingsService.requestExport(),
    successMessage: 'Export requested. We will email a download link when it is ready.',
    errorTitle: 'Could not request the export',
    onSuccess: invalidate,
  });
}
