import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import {
  addOnsService,
  brandingService,
  workflowsService,
} from '../services/customization.service';

export const customizationKeys = {
  all: ['customization'] as const,
  branding: () => [...customizationKeys.all, 'branding'] as const,
  addOns: () => [...customizationKeys.all, 'add-ons'] as const,
  workflows: () => [...customizationKeys.all, 'workflows'] as const,
};

export const customizationQueries = {
  branding: () =>
    queryOptions({
      queryKey: customizationKeys.branding(),
      queryFn: brandingService.overview,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
  addOns: () =>
    queryOptions({
      queryKey: customizationKeys.addOns(),
      queryFn: addOnsService.overview,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
  workflows: () =>
    queryOptions({
      queryKey: customizationKeys.workflows(),
      queryFn: workflowsService.list,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
};
