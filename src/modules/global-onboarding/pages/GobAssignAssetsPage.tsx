import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Laptop, Package } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router';

import OnboardingAssignAssetsPage from '@/modules/lifecycle-ops/pages/OnboardingAssignAssetsPage';

import { GlobalOnboardingLayout } from '../components/GlobalOnboardingLayout';
import { GLOBAL_ONBOARDING_ROUTES } from '../constants/globalOnboarding.constants';
import { gobAssignmentKeys } from '../hooks/useCandidateAssignments';
import { globalOnboardingAssignmentsApi } from '../services/globalOnboarding.assignments.api';

export default function GobAssignAssetsPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const selectedEmployeeId = params.get('employeeId')?.trim() || '';

  const trackerQuery = useQuery({
    queryKey: gobAssignmentKeys.tracker({}),
    queryFn: () => globalOnboardingAssignmentsApi.getTracker({}),
  });

  const converted = useMemo(
    () =>
      (trackerQuery.data?.items ?? []).filter(
        (row) => Boolean(row.convertedEmployeePublicId),
      ),
    [trackerQuery.data?.items],
  );

  return (
    <GlobalOnboardingLayout>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Laptop className="size-5 text-[var(--gob-gold)]" />
            <h1 className="text-xl font-semibold tracking-tight text-[var(--gob-text-primary)]">
              Assign Assets
            </h1>
          </div>
          <p className="mt-0.5 text-xs text-[var(--gob-text-secondary)]">
            Assign Day-1 hardware to employees converted from Global Onboarding. Allocations appear
            under employee <strong>My Assets</strong> (<code className="text-[10px]">/me/assets</code>
            ).
          </p>
        </div>
      </header>

      {!selectedEmployeeId ? (
        <section className="space-y-3 rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-4">
          <div className="flex items-center gap-2">
            <Package className="size-4 text-[var(--gob-gold)]" />
            <div>
              <p className="text-sm font-semibold text-[var(--gob-text-primary)]">
                Converted Global Onboarding employees
              </p>
              <p className="text-[11px] text-[var(--gob-text-muted)]">
                Select a converted candidate to open the Assign Assets desk.
              </p>
            </div>
          </div>

          {trackerQuery.isLoading ? (
            <p className="text-xs text-[var(--gob-text-muted)]">Loading converted employees…</p>
          ) : null}

          {trackerQuery.isError ? (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
              Unable to load Global Onboarding conversions. You can still search employees below.
            </p>
          ) : null}

          {converted.length > 0 ? (
            <ul className="divide-y divide-[var(--gob-border)] overflow-hidden rounded-lg border border-[var(--gob-border)]">
              {converted.map((row) => (
                <li key={row.assignmentId}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left hover:bg-white/5"
                    onClick={() =>
                      navigate(
                        `${GLOBAL_ONBOARDING_ROUTES.assignAssets}?employeeId=${encodeURIComponent(row.convertedEmployeePublicId!)}`,
                      )
                    }
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-[var(--gob-text-primary)]">
                        {row.candidateName}
                      </span>
                      <span className="block text-[11px] text-[var(--gob-text-muted)]">
                        {[row.convertedEmployeeCode, row.candidateEmail, row.packName]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                      Converted
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : !trackerQuery.isLoading ? (
            <p className="rounded-lg border border-dashed border-[var(--gob-border)] px-3 py-4 text-center text-xs text-[var(--gob-text-muted)]">
              No Global Onboarding conversions yet. Convert a candidate from HR Review, or search the
              employee directory in the desk below.
            </p>
          ) : null}
        </section>
      ) : null}

      <OnboardingAssignAssetsPage embedded />
    </GlobalOnboardingLayout>
  );
}
