import { StatusBadge } from '@/components/common/StatusBadge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { DATA_SCOPE_META, DATA_SCOPES } from '../constants/aiPolicies.constants';

import { PolicyToggleRow } from './PolicyToggleRow';

export function DataScopesCard({ disabled }: { disabled: boolean }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Data access</CardTitle>
        <CardDescription className="text-[13px]">
          What the assistant may read when answering. The backend still enforces each user’s own
          permissions, so it never sees more than the person asking.
        </CardDescription>
      </CardHeader>
      <CardContent className="divide-y">
        {DATA_SCOPES.map((scope) => (
          <PolicyToggleRow
            key={scope}
            name={`scopes.${scope}`}
            label={DATA_SCOPE_META[scope].label}
            description={DATA_SCOPE_META[scope].description}
            badge={
              DATA_SCOPE_META[scope].sensitive && (
                <StatusBadge tone="warning" label="Sensitive" dot={false} />
              )
            }
            disabled={disabled}
          />
        ))}
        <PolicyToggleRow
          name="redactPii"
          label="Redact personal data"
          description="Mask PAN, Aadhaar, bank accounts, phone numbers and addresses before anything is sent to the model."
          badge={<StatusBadge tone="success" label="Recommended" dot={false} />}
          disabled={disabled}
        />
      </CardContent>
    </Card>
  );
}
