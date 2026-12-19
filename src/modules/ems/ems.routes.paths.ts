export const EMS_ROUTES = {
  dashboard: '/ops/ems/dashboard',
  activity: '/ops/ems/activity',
  employeeAccess: '/ops/ems/employee-access',
  devices: '/ops/ems/devices',
  screenshots: '/ops/ems/screenshots',
  usage: '/ops/ems/usage',
  reports: '/ops/ems/reports',
  settings: '/ops/ems/settings',
  /** Legacy deep links */
  me: '/ops/ems/activity?view=me',
  team: '/ops/ems/activity?view=team',
  organization: '/ops/ems/activity?view=organization',
} as const;