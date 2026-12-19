import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import acme from '@/client/overrides/acme';
import { PERMISSIONS } from '@/permissions/permissions';
import { createTestQueryClient, renderWithProviders } from '@tests/utils/renderWithProviders';

import { employeeKeys as directoryKeys } from '@/services/hrms/employees';

import { employeeKeys } from '../queries/employee.queries';

import { EmployeeForm } from './EmployeeForm';

function renderForm(options: Parameters<typeof renderWithProviders>[1] = {}) {
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(employeeKeys.departments(), [{ id: 'dep-eng', name: 'Engineering' }]);
  queryClient.setQueryData(directoryKeys.lookups, {
    organizations: [],
    departments: [{ id: 'dep-eng', name: 'Engineering' }],
    designations: [],
    locations: [],
    statuses: [],
    shifts: [],
    employmentTypes: [],
    managers: [],
    countryRegions: [],
    legalEntities: [],
  });
  const onSubmit = vi.fn(async () => undefined);

  const result = renderWithProviders(
    <EmployeeForm submitLabel="Save" pending={false} onSubmit={onSubmit} onCancel={vi.fn()} />,
    { queryClient, ...options },
  );
  return { ...result, onSubmit };
}

describe('EmployeeForm', () => {
  it('renders the product default fields', async () => {
    const { user } = renderForm();
    await user.click(screen.getByRole('button', { name: /personal information/i }));
    expect(screen.getByLabelText(/blood group/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/uniform size/i)).not.toBeInTheDocument();
  });

  it('applies client field rules and custom fields', async () => {
    const { user, onSubmit } = renderForm({ client: acme.config });

    expect(screen.queryByLabelText(/blood group/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /job & department/i }));
    expect(screen.getByLabelText(/uniform size/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /review & submit/i }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Personal email is required')).toBeInTheDocument();
    expect(screen.getByText('Uniform size is required')).toBeInTheDocument();
    expect(screen.getByText('First name is required')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows salary only with the view-salary permission', async () => {
    const { unmount } = renderForm();
    expect(screen.queryByLabelText(/annual salary/i)).not.toBeInTheDocument();
    unmount();

    const { user } = renderForm({ permissions: [PERMISSIONS.EMPLOYEE.VIEW_SALARY] });
    await user.click(screen.getByRole('button', { name: /compensation/i }));
    expect(screen.getByLabelText(/annual salary/i)).toBeInTheDocument();
  });
});
