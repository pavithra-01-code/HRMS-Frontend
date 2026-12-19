import { TextField } from '@/components/forms/TextField';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { BlockedTopicsField } from './BlockedTopicsField';
import { PolicyToggleRow } from './PolicyToggleRow';

export function GuardrailsCard({ disabled }: { disabled: boolean }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Guardrails</CardTitle>
        <CardDescription className="text-[13px]">
          Rules applied by the backend to every prompt and answer.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <BlockedTopicsField disabled={disabled} />
        <TextField
          name="guardrails.maxResponseWords"
          label="Maximum response length (words)"
          type="number"
          required
          disabled={disabled}
          className="sm:max-w-xs"
        />
        <div className="divide-y">
          <PolicyToggleRow
            name="guardrails.requireCitations"
            label="Cite policy sources"
            description="Answers link to the policy and version they rely on; unsupported answers are flagged."
            disabled={disabled}
          />
          <PolicyToggleRow
            name="guardrails.humanReviewForActions"
            label="Human review for actions"
            description="Anything that changes data, such as applying for leave, waits for the user to confirm."
            disabled={disabled}
          />
        </div>
      </CardContent>
    </Card>
  );
}
