import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { FormProvider, useWatch } from 'react-hook-form';

import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { LWF_FREQUENCY_OPTIONS, TAX_REGIME_OPTIONS } from '../constants/payroll.constants';
import { useReportDirty } from '../hooks/useGuardedTabs';
import { useSaveStatutory } from '../hooks/usePayrollConfig';
import {
  statutorySchema,
  type StatutoryInput,
  type StatutoryValues,
} from '../schemas/payroll.schema';
import type { PayrollConfigMeta, StatePtSlabs, StatutorySettings } from '../types/payroll.types';

import { SettingsSaveBar } from './SettingsSaveBar';
import { SettingSwitch } from './SettingSwitch';

const FORM_ID = 'statutory-form';

const toFormValues = (settings: StatutorySettings): StatutoryInput => ({
  pf: { ...settings.pf },
  esi: { ...settings.esi },
  pt: { enabled: settings.pt.enabled },
  lwf: { ...settings.lwf },
  tds: { ...settings.tds },
  gratuity: { ...settings.gratuity },
});

interface SectionProps {
  title: string;
  description: string;
  /** Name of the on/off switch for the whole section, if it has one. */
  toggle?: string;
  enabled?: boolean;
  children: ReactNode;
}

function Section({ title, description, toggle, enabled = true, children }: SectionProps) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {toggle && <SettingSwitch name={toggle} label={`Apply ${title}`} />}
        <fieldset
          disabled={!enabled}
          className="grid min-w-0 grid-cols-1 gap-4 disabled:opacity-60 sm:grid-cols-2"
        >
          {children}
        </fieldset>
      </CardContent>
    </Card>
  );
}

function PtSlabsTable({ state }: { state: StatePtSlabs }) {
  const format = useFormatters();
  return (
    <div className="min-w-0 rounded-lg border">
      <div className="flex items-baseline justify-between gap-2 border-b px-3 py-2">
        <p className="text-[13px] font-semibold">{state.state}</p>
        {state.note && <p className="truncate text-xs text-muted-foreground">{state.note}</p>}
      </div>
      <table className="w-full text-[13px]">
        <caption className="sr-only">Professional tax slabs for {state.state}</caption>
        <thead>
          <tr className="text-xs text-muted-foreground">
            <th scope="col" className="px-3 py-1.5 text-left font-medium">
              Monthly gross
            </th>
            <th scope="col" className="px-3 py-1.5 text-right font-medium">
              PT / month
            </th>
          </tr>
        </thead>
        <tbody>
          {state.slabs.map((slab) => (
            <tr key={slab.from} className="border-t">
              <td className="px-3 py-1.5 tabular-nums">
                {slab.to === undefined
                  ? `${format.currency(slab.from)} and above`
                  : `${format.currency(slab.from)} – ${format.currency(slab.to)}`}
              </td>
              <td className="px-3 py-1.5 text-right font-medium tabular-nums">
                {slab.amount ? format.currency(slab.amount) : 'Nil'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface StatutoryFormProps {
  settings: StatutorySettings & PayrollConfigMeta;
  canEdit: boolean;
  onDirtyChange: (dirty: boolean) => void;
}

export function StatutoryForm({ settings, canEdit, onDirtyChange }: StatutoryFormProps) {
  const format = useFormatters();
  const save = useSaveStatutory();
  const values = useMemo(() => toFormValues(settings), [settings]);
  const form = useZodForm<StatutoryInput, StatutoryValues>(statutorySchema, { values });
  const applyServerErrors = useServerErrors(form);
  const dirty = form.formState.isDirty;
  useReportDirty(dirty, onDirtyChange);

  const [pf, esi, pt, lwf, gratuity] = useWatch({
    control: form.control,
    name: ['pf.enabled', 'esi.enabled', 'pt.enabled', 'lwf.enabled', 'gratuity.enabled'],
  });

  const submit = form.handleSubmit(async (submitted) => {
    try {
      await save.mutateAsync(submitted);
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form id={FORM_ID} onSubmit={submit} noValidate className="space-y-5">
        <fieldset disabled={!canEdit} className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-2">
          <Section
            title="PF"
            description="Employees' Provident Fund. Contributions are on Basic, up to the wage ceiling unless a structure pays on actual Basic."
            toggle="pf.enabled"
            enabled={Boolean(pf)}
          >
            <TextField name="pf.employeeRate" label="Employee rate (%)" type="number" required />
            <TextField name="pf.employerRate" label="Employer rate (%)" type="number" required />
            <TextField name="pf.wageCeiling" label="Wage ceiling / month" type="number" required />
            <TextField
              name="pf.adminChargesRate"
              label="Admin charges (%)"
              type="number"
              required
            />
            <SettingSwitch
              name="pf.vpfAllowed"
              label="Allow voluntary PF (VPF)"
              description="Employees can contribute above 12% from their own pay."
              className="sm:col-span-2"
            />
          </Section>

          <Section
            title="ESI"
            description="Employees' State Insurance, for people whose gross is at or under the wage ceiling."
            toggle="esi.enabled"
            enabled={Boolean(esi)}
          >
            <TextField name="esi.employeeRate" label="Employee rate (%)" type="number" required />
            <TextField name="esi.employerRate" label="Employer rate (%)" type="number" required />
            <TextField
              name="esi.wageCeiling"
              label="Wage ceiling / month (gross)"
              type="number"
              required
              className="sm:col-span-2"
            />
          </Section>

          <Section
            title="Professional tax"
            description="Deducted by state slabs on monthly gross. Slabs follow each state's notification."
            toggle="pt.enabled"
            enabled={Boolean(pt)}
          >
            {settings.pt.slabs.map((state) => (
              <PtSlabsTable key={state.state} state={state} />
            ))}
          </Section>

          <Section
            title="LWF"
            description="Labour Welfare Fund, for states that levy it."
            toggle="lwf.enabled"
            enabled={Boolean(lwf)}
          >
            <TextField
              name="lwf.employeeContribution"
              label="Employee contribution"
              type="number"
              required
            />
            <TextField
              name="lwf.employerContribution"
              label="Employer contribution"
              type="number"
              required
            />
            <SelectField
              name="lwf.frequency"
              label="Frequency"
              required
              options={LWF_FREQUENCY_OPTIONS}
              className="sm:col-span-2"
            />
          </Section>

          <Section
            title="TDS"
            description="Income tax withheld each month from projected annual income."
          >
            <SelectField
              name="tds.defaultRegime"
              label="Default regime"
              required
              options={TAX_REGIME_OPTIONS}
              description="Used until an employee declares otherwise."
            />
            <TextField
              name="tds.standardDeduction"
              label="Standard deduction / year"
              type="number"
              required
            />
            <SettingSwitch
              name="tds.allowRegimeChange"
              label="Let employees choose their regime"
              description="Once a year, in the declaration window."
              className="sm:col-span-2"
            />
          </Section>

          <Section
            title="Gratuity"
            description="Payment of Gratuity Act: 15 days' Basic per year of service on exit."
            toggle="gratuity.enabled"
            enabled={Boolean(gratuity)}
          >
            <TextField
              name="gratuity.eligibilityYears"
              label="Eligible after (years)"
              type="number"
              required
            />
            <TextField name="gratuity.ceiling" label="Ceiling" type="number" required />
            <SettingSwitch
              name="gratuity.includeInCtc"
              label="Show gratuity as part of CTC"
              description="Adds 4.81% of Basic to offer letters."
              className="sm:col-span-2"
            />
          </Section>
        </fieldset>

        <SettingsSaveBar
          formId={FORM_ID}
          dirty={dirty}
          pending={save.isPending}
          canEdit={canEdit}
          onDiscard={() => form.reset()}
          lastSaved={`Last saved ${format.dateTime(settings.updatedAt)} by ${settings.updatedBy}`}
        />
      </form>
    </FormProvider>
  );
}
