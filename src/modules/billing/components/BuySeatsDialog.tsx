import { FormProvider, useWatch } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { toISODate } from '@/utils/date/parseDate';

import {
  GST_RATE,
  INVOICE_NET_DAYS,
  SEAT_PRODUCT_META,
  SEAT_PRODUCT_OPTIONS,
  SEAT_PURCHASE_LIMITS,
  type SeatProduct,
} from '../constants/billing.constants';
import { useBuySeats } from '../hooks/useBilling';
import {
  createBuySeatsSchema,
  type BuySeatsInput,
  type BuySeatsValues,
} from '../schemas/billing.schema';
import type { BillingPlan, SeatLine } from '../types/billing.types';
import { maxPurchasable, proRatedSeatCost } from '../utils/billingMath';

const DEFAULT_QUANTITY = 5;

interface BuySeatsDialogProps {
  /** The module to preselect; null keeps the dialog closed. */
  product: SeatProduct | null;
  plan: BillingPlan;
  seats: readonly SeatLine[];
  onOpenChange: (open: boolean) => void;
}

export function BuySeatsDialog({ product, plan, seats, onOpenChange }: BuySeatsDialogProps) {
  return (
    <FormDialog
      open={product !== null}
      onOpenChange={onOpenChange}
      title="Buy seats"
      description="Seats are available straight away. You are invoiced pro rata until your renewal date."
    >
      {product && (
        <BuySeatsForm
          product={product}
          plan={plan}
          seats={seats}
          onClose={() => onOpenChange(false)}
        />
      )}
    </FormDialog>
  );
}

function BuySeatsForm({
  product,
  plan,
  seats,
  onClose,
}: {
  product: SeatProduct;
  plan: BillingPlan;
  seats: readonly SeatLine[];
  onClose: () => void;
}) {
  const format = useFormatters();
  const buy = useBuySeats();
  const maxFor = (item: SeatProduct) => maxPurchasable(item, seats);
  const form = useZodForm<BuySeatsInput, BuySeatsValues>(createBuySeatsSchema(maxFor), {
    defaultValues: { product, quantity: Math.min(DEFAULT_QUANTITY, maxFor(product)) },
  });
  const applyServerErrors = useServerErrors(form);
  const [selected, quantity] = useWatch({ control: form.control, name: ['product', 'quantity'] });

  const line = seats.find((item) => item.product === selected);
  const max = selected ? maxFor(selected) : SEAT_PURCHASE_LIMITS.max;
  const validQuantity =
    typeof quantity === 'number' && Number.isFinite(quantity) && quantity >= 1 && quantity <= max;
  const quote =
    line && validQuantity
      ? proRatedSeatCost({
          quantity,
          monthlyPrice: line.monthlyPrice,
          from: toISODate(new Date()),
          termStart: plan.termStart,
          renewalDate: plan.renewalDate,
        })
      : null;

  const submit = form.handleSubmit(async (values) => {
    try {
      await buy.mutateAsync(values);
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <SelectField
          name="product"
          label="Module"
          required
          options={SEAT_PRODUCT_OPTIONS.filter((option) =>
            seats.some((item) => item.product === option.value),
          )}
        />
        <TextField
          name="quantity"
          label="Additional seats"
          type="number"
          required
          description={
            line
              ? `${line.licensed} licensed now · up to ${max} more`
              : `Between ${SEAT_PURCHASE_LIMITS.min} and ${SEAT_PURCHASE_LIMITS.max}`
          }
        />

        <div className="rounded-xl border bg-muted/40 p-4 sm:col-span-2">
          {quote && line ? (
            <dl className="space-y-2 text-[13px]">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">
                  {quantity} × {format.currency(quote.unitPrice)} for {quote.remainingDays} of{' '}
                  {quote.termDays} days
                </dt>
                <dd className="tabular-nums">{format.currency(quote.subtotal)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">IGST @ {Math.round(GST_RATE * 100)}%</dt>
                <dd className="tabular-nums">{format.currency(quote.gst)}</dd>
              </div>
              <div className="flex justify-between gap-3 border-t pt-2 font-semibold">
                <dt>Due within {INVOICE_NET_DAYS} days</dt>
                <dd className="tabular-nums">{format.currency(quote.total)}</dd>
              </div>
              <p className="pt-1 text-xs text-muted-foreground">
                Adds {format.currency(quote.annualIncrease)} + GST to the renewal on{' '}
                {format.date(plan.renewalDate)} at {format.currency(line.monthlyPrice)} per{' '}
                {SEAT_PRODUCT_META[line.product].label} seat a month.
              </p>
            </dl>
          ) : (
            <p className="text-[13px] text-muted-foreground">
              Enter the number of seats to see the pro-rated cost.
            </p>
          )}
        </div>

        <div className="sm:col-span-2">
          <FormActions
            submitLabel={quote ? `Buy for ${format.currency(quote.total)}` : 'Buy seats'}
            onCancel={onClose}
            pending={buy.isPending}
          />
        </div>
      </form>
    </FormProvider>
  );
}
