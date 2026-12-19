import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { SEAT_PRODUCT_META } from '../constants/billing.constants';
import { billingKeys, billingQueries } from '../queries/billing.queries';
import { billingService } from '../services/billing.service';
import type { BuySeatsPayload, Invoice } from '../types/billing.types';

export function useBillingOverview() {
  return useQuery(billingQueries.overview());
}

export function useBuySeats() {
  const queryClient = useQueryClient();
  return useApiMutation<Invoice, BuySeatsPayload>({
    mutationFn: billingService.buySeats,
    successMessage: (invoice, { product, quantity }) =>
      `${quantity} ${SEAT_PRODUCT_META[product].label} ${quantity === 1 ? 'seat' : 'seats'} added · invoice ${invoice.number} raised`,
    errorTitle: 'Could not add the seats',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: billingKeys.all }),
  });
}
