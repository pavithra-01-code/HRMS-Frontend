import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import {
  accessControlService,
  fieldSecurityService,
  impersonationService,
} from '../services/accessControl.service';

export const accessControlKeys = {
  all: ['access-control'] as const,
  overview: () => [...accessControlKeys.all, 'overview'] as const,
  fieldSecurity: () => [...accessControlKeys.all, 'field-security'] as const,
  impersonation: () => [...accessControlKeys.all, 'impersonation'] as const,
};

export const accessControlQueries = {
  overview: () =>
    queryOptions({
      queryKey: accessControlKeys.overview(),
      queryFn: accessControlService.overview,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
  fieldSecurity: () =>
    queryOptions({
      queryKey: accessControlKeys.fieldSecurity(),
      queryFn: fieldSecurityService.overview,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
  impersonation: () =>
    queryOptions({
      queryKey: accessControlKeys.impersonation(),
      queryFn: impersonationService.overview,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
};
