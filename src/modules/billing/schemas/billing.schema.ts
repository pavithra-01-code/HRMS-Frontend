import { z } from 'zod';

import { zEnum } from '@/utils/validation/zodHelpers';

import {
  SEAT_PRODUCT_META,
  SEAT_PRODUCTS,
  SEAT_PURCHASE_LIMITS,
  type SeatProduct,
} from '../constants/billing.constants';

/** `maxFor` gives the most seats of a product that can be bought now. */
export function createBuySeatsSchema(maxFor: (product: SeatProduct) => number) {
  return z
    .object({
      product: zEnum(SEAT_PRODUCTS, 'Module'),
      quantity: z
        .number({ error: 'Seats is required' })
        .int('Whole seats only')
        .min(SEAT_PURCHASE_LIMITS.min, `Buy at least ${SEAT_PURCHASE_LIMITS.min} seat`)
        .max(SEAT_PURCHASE_LIMITS.max, `At most ${SEAT_PURCHASE_LIMITS.max} seats at a time`),
    })
    .superRefine(({ product, quantity }, context) => {
      const max = maxFor(product);
      if (quantity > max) {
        context.addIssue({
          code: 'custom',
          path: ['quantity'],
          message: max
            ? `At most ${max} more ${SEAT_PRODUCT_META[product].label} seats with your Core HR licence`
            : `${SEAT_PRODUCT_META[product].label} already covers every Core HR seat`,
        });
      }
    });
}

export type BuySeatsInput = z.input<ReturnType<typeof createBuySeatsSchema>>;
export type BuySeatsValues = z.output<ReturnType<typeof createBuySeatsSchema>>;
