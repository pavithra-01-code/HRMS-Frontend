import { apiClient } from '@/services/api/apiClient';

import { BILLING_ENDPOINTS } from '../constants/billing.constants';
import type { BillingOverview, BuySeatsPayload, Invoice } from '../types/billing.types';

export const billingService = {
  overview: () => apiClient.get<BillingOverview>(BILLING_ENDPOINTS.overview).then((r) => r.data),

  buySeats: (payload: BuySeatsPayload) =>
    apiClient.post<Invoice>(BILLING_ENDPOINTS.seats, payload).then((r) => r.data),
};
