/** Core routes owned by the application shell. Module routes live in each module's constants. */
export const ROUTES = {
  root: '/',
  login: '/login',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  forbidden: '/403',
} as const;

export const RETURN_TO_PARAM = 'returnTo';
