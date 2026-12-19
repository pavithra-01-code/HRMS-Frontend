import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders } from '@tests/utils/renderWithProviders';

import { FormulaBuilderExperience } from './FormulaBuilderExperience';

vi.mock('./FormulaBuilderWorkspace', () => ({
  FormulaBuilderWorkspace: () => <div data-testid="legacy-formula-workspace">Legacy workspace</div>,
}));

vi.mock('../hooks/useGlobalPayroll', () => {
  const mutation = () => ({ mutateAsync: vi.fn(), isPending: false });
  return {
    useGlobalPayrollStatutoryRules: () => ({
      data: [
        {
          id: 'rule-1',
          code: 'UAE-GPSSA',
          name: 'UAE GPSSA Pension',
          description: 'Pension',
          countryCode: 'AE',
          ruleType: 'GPSSA',
          status: 'Draft',
          currentVersionLabel: 'v0.1',
        },
      ],
      isLoading: false,
    }),
    useGlobalPayrollFormulas: () => ({ data: [], isLoading: false }),
    useGlobalPayrollStatutoryRule: () => ({
      data: {
        id: 'rule-1',
        code: 'UAE-GPSSA',
        name: 'UAE GPSSA Pension',
        description: 'Pension',
        countryCode: 'AE',
        ruleType: 'GPSSA',
        status: 'Draft',
        currentVersionLabel: 'v0.1',
        disclaimer: '',
        createdDate: '2026-01-01',
        currentVersion: {
          id: 'ver-1',
          versionLabel: 'v0.1',
          status: 'Draft',
          isImmutable: false,
          ratesJson: '',
          createdDate: '2026-01-01',
        },
        versions: [],
        activities: [],
      },
      isLoading: false,
    }),
    useSaveGlobalPayrollStatutoryRule: mutation,
    useValidateStatutoryRule: mutation,
    usePublishStatutoryRule: mutation,
    useCreateStatutoryRuleVersion: mutation,
    useSimulateStatutoryRule: mutation,
    useTestRunFormula: mutation,
    useValidateFormula: mutation,
    usePublishFormula: mutation,
    useSaveGlobalPayrollFormula: mutation,
    useGlobalPayrollFormula: () => ({ data: null, isLoading: false }),
    useFormulaVariables: () => ({ data: [], isLoading: false }),
    useCreateFormulaVersion: mutation,
  };
});

describe('FormulaBuilderExperience', () => {
  it('shows the guided GPSSA workspace and hides the legacy workspace by default', async () => {
    const { user } = renderWithProviders(
      <FormulaBuilderExperience countryCode="AE" currencyCode="AED" />,
    );

    expect(screen.getByTestId('guided-statutory-workspace')).toBeInTheDocument();
    expect(screen.queryByTestId('legacy-formula-workspace')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /GPSSA – Pension/i })).toBeInTheDocument();
    expect(screen.getByText(/no stored rates/i)).toBeInTheDocument();
    expect(screen.queryByDisplayValue('11')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Legacy / Advanced Workspace' }));

    expect(screen.getByTestId('legacy-formula-workspace')).toBeInTheDocument();
    expect(screen.queryByTestId('guided-statutory-workspace')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Guided Workspace' }));

    expect(screen.getByTestId('guided-statutory-workspace')).toBeInTheDocument();
    expect(screen.queryByTestId('legacy-formula-workspace')).not.toBeInTheDocument();
  });

  it('does not open the legacy workspace for a non-UAE country until requested', async () => {
    const { user } = renderWithProviders(
      <FormulaBuilderExperience countryCode="IN" currencyCode="INR" />,
    );

    expect(screen.getByText(/currently supports UAE/i)).toBeInTheDocument();
    expect(screen.queryByTestId('legacy-formula-workspace')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Open Legacy \/ Advanced Workspace/i }));
    expect(screen.getByTestId('legacy-formula-workspace')).toBeInTheDocument();
  });
});
