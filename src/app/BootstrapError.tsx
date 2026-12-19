import { ClientConfigError } from '@/client/resolveClientConfig';
import { ErrorState } from '@/components/feedback/ErrorState';

/** Shown when the app cannot start (invalid environment/client config, unreachable API, …). */
export function BootstrapError({ error }: { error: unknown }) {
  const details = error instanceof ClientConfigError ? error.issues : null;

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-6">
      <ErrorState
        title="The application could not start"
        error={error}
        onRetry={() => window.location.reload()}
      />
      {details && import.meta.env.DEV && (
        <ul className="max-w-xl list-disc space-y-1 pl-5 font-mono text-xs text-muted-foreground">
          {details.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      )}
    </main>
  );
}
