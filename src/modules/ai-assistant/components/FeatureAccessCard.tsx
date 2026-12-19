import { useController, useFormContext, useWatch } from 'react-hook-form';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/utils/cn';

import {
  AI_FEATURE_META,
  AI_ROLE_LABELS,
  AI_ROLES,
  type AiRole,
} from '../constants/aiPolicies.constants';
import type { AiPolicyInput } from '../schemas/aiPolicies.schema';
import { roleAvailability } from '../utils/aiBudget';

function FeatureRow({ index, disabled }: { index: number; disabled: boolean }) {
  const { control } = useFormContext<AiPolicyInput>();
  const featureKey = useWatch({ control, name: `features.${index}.key` });
  const enabled = useController({ control, name: `features.${index}.enabled` });
  const roles = useController({ control, name: `features.${index}.roles` });
  const meta = AI_FEATURE_META[featureKey];
  const selected = roles.field.value;

  const toggleRole = (role: AiRole, checked: boolean) =>
    roles.field.onChange(
      checked
        ? AI_ROLES.filter((item) => item === role || selected.includes(item))
        : selected.filter((item) => item !== role),
    );

  return (
    <tr className="border-b last:border-b-0">
      <td className="py-3 pr-4 pl-4 align-top sm:pl-5">
        <p className="text-[13px] font-medium">{meta.label}</p>
        <p className="text-xs text-muted-foreground">{meta.description}</p>
        {roles.fieldState.error?.message && (
          <p role="alert" className="mt-1 text-xs font-medium text-destructive">
            {roles.fieldState.error.message}
          </p>
        )}
      </td>
      <td className="px-3 py-3 text-center align-top">
        <Switch
          checked={enabled.field.value}
          onCheckedChange={enabled.field.onChange}
          disabled={disabled}
          aria-label={`Turn ${meta.label} on or off`}
        />
      </td>
      {AI_ROLES.map((role) => (
        <td key={role} className="px-3 py-3 text-center align-top last:pr-4 sm:last:pr-5">
          <Checkbox
            checked={selected.includes(role)}
            disabled={disabled || !enabled.field.value}
            onCheckedChange={(value) => toggleRole(role, value === true)}
            aria-label={`${meta.label} for ${AI_ROLE_LABELS[role]}`}
            className={cn(!enabled.field.value && 'opacity-40')}
          />
        </td>
      ))}
    </tr>
  );
}

export function FeatureAccessCard({ disabled }: { disabled: boolean }) {
  const { control } = useFormContext<AiPolicyInput>();
  const features = useWatch({ control, name: 'features' });
  const matrix = roleAvailability(features, AI_ROLES);

  return (
    <Card className="gap-0 overflow-hidden pb-0 sm:pb-0">
      <CardHeader className="pb-4">
        <CardTitle className="text-base">Assistant features</CardTitle>
        <CardDescription className="text-[13px]">
          Turn features on and choose which roles see them.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        <div className="relative overflow-x-auto border-t">
          <table className="w-full min-w-[40rem] text-left">
            <thead className="bg-muted/60 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              <tr>
                <th className="py-2.5 pr-4 pl-4 font-medium sm:pl-5">Feature</th>
                <th className="px-3 py-2.5 text-center font-medium">On</th>
                {AI_ROLES.map((role) => (
                  <th
                    key={role}
                    className="px-3 py-2.5 text-center font-medium whitespace-nowrap last:pr-4 sm:last:pr-5"
                  >
                    {AI_ROLE_LABELS[role]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {features.map((feature, index) => (
                <FeatureRow key={feature.key} index={index} disabled={disabled} />
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap gap-1.5 border-t bg-muted/30 px-4 py-3 sm:px-5">
          {AI_ROLES.map((role) => (
            <StatusBadge
              key={role}
              tone={matrix[role].length ? 'primary' : 'neutral'}
              dot={false}
              label={`${AI_ROLE_LABELS[role]} · ${matrix[role].length} of ${features.length}`}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
