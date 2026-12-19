import { subDays, parseISO } from 'date-fns';

import {
  BASE_PRODUCT,
  BILLING_ENDPOINTS,
  SEAT_PRODUCT_META,
  SEAT_PURCHASE_LIMITS,
} from '@/modules/billing/constants/billing.constants';
import type { BuySeatsPayload, Invoice, SeatLine } from '@/modules/billing/types/billing.types';
import { maxPurchasable, resolveInvoiceStatus } from '@/modules/billing/utils/billingMath';
import { PERMISSIONS } from '@/permissions/permissions';
import { toISODate } from '@/utils/date/parseDate';

import {
  NEXT_INVOICE_SEQUENCE,
  buildInvoice,
  createBillingPlan,
  createInvoices,
  createSeats,
  createUsage,
  proRataLine,
} from '../data/billing';
import { MockHttpError, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

const plan = createBillingPlan();
let seats: SeatLine[] = createSeats();
let usage = createUsage(plan);
let invoices: Invoice[] = createInvoices(plan);
let nextSequence = NEXT_INVOICE_SEQUENCE;

function invalid(field: string, message: string): never {
  throw new MockHttpError(422, {
    code: 'VALIDATION',
    message: 'Validation failed',
    fieldErrors: { [field]: message },
  });
}

export const billingHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: BILLING_ENDPOINTS.overview,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.BILLING.MANAGE);
      const today = toISODate(new Date());
      return {
        data: {
          plan,
          seats,
          usage,
          invoices: invoices.map((invoice) => ({
            ...invoice,
            status: resolveInvoiceStatus(invoice, today),
          })),
        },
      };
    },
  },
  {
    method: 'POST',
    path: BILLING_ENDPOINTS.seats,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.BILLING.MANAGE);
      const { product, quantity } = request.body as BuySeatsPayload;
      const line = seats.find((item) => item.product === product);
      if (!line) invalid('product', 'This module is not on your plan');
      if (
        !Number.isInteger(quantity) ||
        quantity < SEAT_PURCHASE_LIMITS.min ||
        quantity > SEAT_PURCHASE_LIMITS.max
      ) {
        invalid(
          'quantity',
          `Enter between ${SEAT_PURCHASE_LIMITS.min} and ${SEAT_PURCHASE_LIMITS.max} seats`,
        );
      }
      const max = maxPurchasable(product, seats);
      if (quantity > max) {
        invalid(
          'quantity',
          `${SEAT_PRODUCT_META[product].label} cannot exceed your ${SEAT_PRODUCT_META[BASE_PRODUCT].label} seats; buy those first`,
        );
      }

      const today = new Date();
      const invoice = buildInvoice({
        sequence: nextSequence,
        issuedOn: today,
        periodStart: toISODate(today),
        periodEnd: toISODate(subDays(parseISO(plan.renewalDate), 1)),
        lines: [proRataLine(product, quantity, toISODate(today), plan)],
      });
      nextSequence += 1;
      invoices = [invoice, ...invoices];
      seats = seats.map((item) =>
        item === line ? { ...item, licensed: item.licensed + quantity } : item,
      );
      if (product === BASE_PRODUCT) {
        const licensed = line.licensed + quantity;
        usage = usage.map((month, index) =>
          index === usage.length - 1 ? { ...month, licensed } : month,
        );
      }
      return { status: 201, data: invoice };
    },
  },
];
