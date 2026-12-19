import { isRouteErrorResponse, useRouteError } from 'react-router';

import { ErrorState } from './ErrorState';
import { NotFoundState } from './NotFoundState';

/** Used as `errorElement` so a crashing route never blanks the whole application. */
export function RouteErrorBoundary() {
  const error = useRouteError();

  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NotFoundState />;
  }

  console.error(error);
  return (
    <ErrorState
      title="This page failed to load"
      error={error}
      onRetry={() => window.location.reload()}
    />
  );
}
