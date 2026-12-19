import { BriefcaseBusiness } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { RECRUITMENT_ROUTES } from './constants/recruitment.constants';

/** Recruitment module — ATS is the live hiring surface (legacy routes redirect into ATS). */
export const recruitmentModule = defineModule({
  key: 'recruitment',
  name: 'Recruitment',
  description: 'Hiring pipeline, candidates and offer letters.',
  basePath: RECRUITMENT_ROUTES.home,
  icon: BriefcaseBusiness,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.RECRUITMENT),
  accessPermissions: [PERMISSIONS.RECRUITMENT.MANAGE, PERMISSIONS.EMPLOYEE.VIEW_ALL],
  navigation: [
    { key: 'recruitment.ats.dashboard', label: 'Dashboard', path: RECRUITMENT_ROUTES.home },
    { key: 'recruitment.ats.jobs', label: 'Job Requisitions', path: RECRUITMENT_ROUTES.jobs },
    { key: 'recruitment.ats.applicants', label: 'Applicant Manager', path: RECRUITMENT_ROUTES.applicants },
    { key: 'recruitment.ats.pipeline', label: 'Hiring Pipeline', path: RECRUITMENT_ROUTES.pipeline },
    { key: 'recruitment.ats.interviews', label: 'Interview Management', path: '/recruitment/ats/interviews' },
    { key: 'recruitment.ats.documents', label: 'Document Collection', path: '/recruitment/ats/documents' },
    { key: 'recruitment.ats.offers', label: 'Offer Management', path: RECRUITMENT_ROUTES.offers },
    { key: 'recruitment.ats.reports', label: 'ATS Reports', path: '/recruitment/ats/reports' },
    { key: 'recruitment.ats.configuration', label: 'Configuration', path: '/recruitment/ats/configuration' },
  ],
  routes: () => import('./routes/recruitment.routes'),
});
