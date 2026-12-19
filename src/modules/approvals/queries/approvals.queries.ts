import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { approvalsService } from '../services/approvals.service';

export const approvalKeys = {
  all: ['approval'] as const,
  inbox: () => [...approvalKeys.all, 'inbox'] as const,
};

export const approvalQueries = {
  inbox: () =>
    queryOptions({
      queryKey: approvalKeys.inbox(),
      queryFn: approvalsService.inbox,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
};
