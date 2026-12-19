import { AlertTriangle, CalendarClock, Plus, Users, Wallet } from 'lucide-react';
import { useCallback, useState } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';
import { exportCsv } from '@/utils/export/exportCsv';

import { BuySeatsDialog } from '../components/BuySeatsDialog';
import { InvoicesTable } from '../components/InvoicesTable';
import { PlanCard } from '../components/PlanCard';
import { SeatLicencesCard } from '../components/SeatLicencesCard';
import { SeatUsageTrendCard } from '../components/SeatUsageTrendCard';
import {
  BASE_PRODUCT,
  BILLING_ROUTES,
  INVOICE_STATUS_META,
  SEAT_WARNING_PERCENT,
  type SeatProduct,
} from '../constants/billing.constants';
import { useBillingOverview } from '../hooks/useBilling';
import type { Invoice } from '../types/billing.types';
import {
  annualSubtotal,
  financialYear,
  gstOn,
  invoiceCsvRows,
  outstanding,
  seatUsagePercent,
  spendInFinancialYear,
} from '../utils/billingMath';

/** SA-3: the subscription plan, seat licences and usage, and invoices. */
export default function BillingPage() {
  const title = useNavItemLabel(BILLING_ROUTES.home, 'Licences & Billing');
  usePageTitle(title);

  const format = useFormatters();
  const { can } = usePermission();
  const canManage = can(PERMISSIONS.BILLING.MANAGE);
  const overview = useBillingOverview();
  const [buying, setBuying] = useState<SeatProduct | null>(null);

  const seats = overview.data?.seats ?? [];
  const invoices = overview.data?.invoices ?? [];
  const plan = overview.data?.plan;
  const core = seats.find((line) => line.product === BASE_PRODUCT);
  const coreUsage = core ? seatUsagePercent(core) : 0;
  const renewalSubtotal = annualSubtotal(seats);
  const today = new Date();
  const fy = financialYear(today);
  const spend = spendInFinancialYear(invoices, today);
  const unpaid = outstanding(invoices);

  const onDownload = useCallback(
    (invoice: Invoice) =>
      exportCsv(`invoice-${invoice.number.replaceAll('/', '-')}.csv`, invoiceCsvRows(invoice), [
        { header: 'Item', value: (row) => row.item },
        { header: 'Quantity', value: (row) => row.quantity },
        { header: 'Unit price (INR)', value: (row) => row.unitPrice },
        { header: 'Amount (INR)', value: (row) => row.amount },
      ]),
    [],
  );

  const exportInvoices = () =>
    exportCsv('invoices.csv', invoices, [
      { header: 'Invoice', value: (i) => i.number },
      { header: 'Period from', value: (i) => i.periodStart },
      { header: 'Period to', value: (i) => i.periodEnd },
      { header: 'Issued', value: (i) => i.issuedOn },
      { header: 'Due', value: (i) => i.dueOn },
      { header: 'Paid on', value: (i) => i.paidOn },
      { header: 'Subtotal (INR)', value: (i) => i.subtotal },
      { header: 'GST (INR)', value: (i) => i.gst },
      { header: 'Total (INR)', value: (i) => i.total },
      { header: 'Status', value: (i) => INVOICE_STATUS_META[i.status].label },
    ]);

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Your subscription, seat licences and invoices. Seats bought mid-term are billed pro rata."
        actions={
          canManage &&
          plan && (
            <Button onClick={() => setBuying(BASE_PRODUCT)}>
              <Plus aria-hidden />
              Buy seats
            </Button>
          )
        }
      />

      <StatGrid>
        <KpiCard
          label="Seats used"
          value={String(core?.active ?? 0)}
          suffix={`/ ${core?.licensed ?? 0}`}
          icon={Users}
          tone={coreUsage >= SEAT_WARNING_PERCENT ? 'warning' : 'primary'}
          trend={overview.data?.usage.map((month) => month.active)}
          footnote={`${coreUsage}% of Core HR seats · ${Math.max(0, (core?.licensed ?? 0) - (core?.active ?? 0))} free`}
        />
        <KpiCard
          label="Next invoice"
          value={format.compactCurrency(renewalSubtotal + gstOn(renewalSubtotal))}
          icon={CalendarClock}
          tone="info"
          footnote={plan ? `Renewal on ${format.date(plan.renewalDate)} · incl. GST` : undefined}
        />
        <KpiCard
          label={`Spend in FY ${fy.label}`}
          value={format.compactCurrency(spend.amount)}
          icon={Wallet}
          tone="success"
          footnote={`${spend.count} ${spend.count === 1 ? 'invoice' : 'invoices'} paid since ${format.date(fy.start)}`}
        />
        <KpiCard
          label="Outstanding"
          value={format.compactCurrency(unpaid.amount)}
          icon={AlertTriangle}
          tone={unpaid.overdue ? 'danger' : 'warning'}
          footnote={`${unpaid.overdue} overdue · ${unpaid.due} due`}
        />
      </StatGrid>

      <QueryState query={overview} loading={<LoadingState rows={6} />}>
        {(loaded) => (
          <>
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
              <SeatUsageTrendCard usage={loaded.usage} />
              <PlanCard plan={loaded.plan} seats={loaded.seats} />
            </div>
            <SeatLicencesCard seats={loaded.seats} canBuy={canManage} onBuy={setBuying} />
            <section className="space-y-3">
              <h2 className="text-base font-semibold">Invoices</h2>
              <InvoicesTable
                invoices={loaded.invoices}
                onDownload={onDownload}
                onExport={exportInvoices}
              />
            </section>
            <BuySeatsDialog
              product={buying}
              plan={loaded.plan}
              seats={loaded.seats}
              onOpenChange={(open) => !open && setBuying(null)}
            />
          </>
        )}
      </QueryState>
    </PageTransition>
  );
}
