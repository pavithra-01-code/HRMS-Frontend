import { Button } from '@/components/ui/button';

import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '../constants/auth.constants';

interface DemoAccountsProps {
  onSelect: (credentials: { email: string; password: string }) => void;
}

/** Development helper listing the mock API's accounts. */
export function DemoAccounts({ onSelect }: DemoAccountsProps) {
  return (
    <div className="space-y-2 rounded-xl border border-dashed bg-muted/40 p-3">
      <p className="text-xs font-medium text-foreground">Role</p>
      <p className="text-xs text-muted-foreground">
        Choose a role to fill sign-in · password <code className="font-mono">{DEMO_PASSWORD}</code>
      </p>
      <div className="flex flex-wrap gap-1.5">
        {DEMO_ACCOUNTS.map((account) => (
          <Button
            key={account.email}
            type="button"
            variant="secondary"
            size="sm"
            className="h-7 px-2.5 text-xs"
            onClick={() => onSelect({ email: account.email, password: DEMO_PASSWORD })}
          >
            {account.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
