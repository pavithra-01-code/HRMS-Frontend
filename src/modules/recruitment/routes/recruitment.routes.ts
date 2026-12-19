import { createElement } from 'react';
import { Navigate, type RouteObject } from 'react-router';

import { lazyPage, type AppRouteHandle } from '@/config/module.types';

/** Legacy HR-7/HR-8 routes had no live API; send them to ATS screens with real data. */
function redirect(to: string) {
  return createElement(Navigate, { to, replace: true });
}

const routes: RouteObject[] = [
  {
    path: 'recruitment',
    handle: { breadcrumb: 'Recruitment' } satisfies AppRouteHandle,
    children: [
      {
        index: true,
        element: redirect('/recruitment/ats/pipeline'),
      },
      {
        path: 'offers',
        element: redirect('/recruitment/ats/offers'),
      },
      {
        path: 'ats',
        handle: { breadcrumb: 'ATS' } satisfies AppRouteHandle,
        lazy: async () => ({ Component: (await import('../pages/ats/AtsShell')).AtsShell }),
        children: [
          { index: true, handle: { breadcrumb: 'Dashboard' } satisfies AppRouteHandle, lazy: lazyPage(() => import('../pages/ats/AtsDashboardPage')) },
          { path: 'jobs', handle: { breadcrumb: 'Job Requisitions' } satisfies AppRouteHandle, lazy: lazyPage(() => import('../pages/ats/AtsJobsPage')) },
          { path: 'applicants', handle: { breadcrumb: 'Applicant Manager' } satisfies AppRouteHandle, lazy: lazyPage(() => import('../pages/ats/AtsApplicantsPage')) },
          { path: 'applicants/:applicationId', handle: { breadcrumb: 'Candidate' } satisfies AppRouteHandle, lazy: lazyPage(() => import('../pages/ats/AtsProfilePage')) },
          { path: 'pipeline', handle: { breadcrumb: 'Hiring Pipeline' } satisfies AppRouteHandle, lazy: lazyPage(() => import('../pages/ats/AtsPipelinePage')) },
          { path: 'interviews', handle: { breadcrumb: 'Interview Management' } satisfies AppRouteHandle, lazy: lazyPage(() => import('../pages/ats/AtsInterviewsPage')) },
          { path: 'documents', handle: { breadcrumb: 'Document Collection' } satisfies AppRouteHandle, lazy: lazyPage(() => import('../pages/ats/AtsDocumentsPage')) },
          { path: 'offers', handle: { breadcrumb: 'Offer Management' } satisfies AppRouteHandle, lazy: lazyPage(() => import('../pages/ats/AtsOffersPage')) },
          { path: 'reports', handle: { breadcrumb: 'ATS Reports' } satisfies AppRouteHandle, lazy: lazyPage(() => import('../pages/ats/AtsReportsPage')) },
          { path: 'configuration', handle: { breadcrumb: 'Configuration' } satisfies AppRouteHandle, lazy: lazyPage(() => import('../pages/ats/AtsConfigPage')) },
        ],
      },
    ],
  },
];

export default routes;
