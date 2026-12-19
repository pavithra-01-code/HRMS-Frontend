/**
 * Production HRMS API surface — mirrors `frontend/src/api` against the .NET `/api/v1` backend.
 * Import concrete modules to avoid type-name collisions across domains.
 */
export { accessApi } from './access';
export { attendanceApi } from './attendance';
export { candidateOnboardingApi } from './candidateOnboardings';
export { dashboardApi } from './dashboard';
export { employeesApi } from './employees';
export { featurePackApi } from './featurePack';
export { inductionApi } from './induction';
export { leaveApi } from './leave';
export { offboardingApi } from './offboardings';
export { organizationApi } from './organization';
export { payrollAdminApi } from './payrollAdmin';
export { payrollSetupApi } from './payrollSetup';
export { payslipApi } from './payslips';
export { peopleInductionApi } from './peopleInduction';
export { profileApi } from './profile';
export {
  attendanceApprovalsApi,
  leaveApprovalsApi,
  resignationApprovalsApi,
} from './teamApprovals';
export { timeMastersApi } from './timeMasters';
export { timeOperationsApi } from './timeOperations';
export { workforceOnboardingApi, workforceOffboardingApi } from './workforceLifecycle';
export { growthApi, systemApi } from './workspace';
export { apiGet, apiPost, apiPut, apiDelete, http, HrmsApiError } from './client';
