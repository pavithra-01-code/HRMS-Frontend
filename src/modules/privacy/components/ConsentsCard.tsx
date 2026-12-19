import { ProgressBar } from '@/components/common/ProgressBar';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { CONSENT_HEALTHY_PERCENT } from '../constants/privacy.constants';
import type { ConsentPurpose } from '../types/privacy.types';
import { consentRate } from '../utils/privacyRules';

/** Consent captured per processing purpose, with withdrawals reflected immediately. */
export function ConsentsCard({ consents }: { consents: ConsentPurpose[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Consent by purpose</CardTitle>
        <CardDescription className="text-[13px]">
          Notices are shown in English and the employee’s preferred language. Withdrawing consent is
          as easy as giving it.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {consents.map((consent) => {
            const rate = consentRate(consent);
            return (
              <li
                key={consent.id}
                className="grid grid-cols-1 gap-3 py-4 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,1fr)_16rem] md:items-center"
              >
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-[13px] font-semibold">
                    {consent.purpose}
                    <StatusBadge
                      tone={consent.optional ? 'neutral' : 'primary'}
                      label={consent.optional ? 'Optional' : 'Needed for the service'}
                      dot={false}
                    />
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{consent.description}</p>
                </div>
                <div className="space-y-1">
                  <p className="flex justify-between text-xs tabular-nums">
                    <span className="text-muted-foreground">
                      {consent.granted} of {consent.total}
                    </span>
                    <span className="font-semibold">{rate}%</span>
                  </p>
                  <ProgressBar
                    value={rate}
                    label={`${consent.purpose} consent rate`}
                    barClassName={rate >= CONSENT_HEALTHY_PERCENT ? 'bg-success' : 'bg-warning'}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
