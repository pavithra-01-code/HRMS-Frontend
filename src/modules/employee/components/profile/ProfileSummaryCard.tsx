import { ProgressBar } from '@/components/common/ProgressBar';
import { StatusBadge } from '@/components/common/StatusBadge';
import { UserAvatar } from '@/components/common/UserAvatar';
import { Card, CardContent } from '@/components/ui/card';

import type { EmployeeProfileDisplay } from '../../utils/buildEmployeeProfileDisplay';

export function ProfileSummaryCard({ profile }: { profile: EmployeeProfileDisplay }) {
  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 flex-1 gap-4">
            <UserAvatar name={profile.fullName} src={profile.avatarUrl} size="lg" />
            <div className="min-w-0 space-y-2">
              <div>
                <h2 className="text-xl font-semibold tracking-tight">{profile.fullName}</h2>
                <p className="text-sm text-muted-foreground">{profile.subtitle}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <StatusBadge label={profile.statusLabel} tone={profile.statusTone} dot />
                <StatusBadge label={profile.employmentLabel} tone="info" dot={false} />
                {profile.mfaEnabled && (
                  <StatusBadge label="MFA enabled" tone="violet" dot={false} />
                )}
              </div>
            </div>
          </div>
          <dl className="grid shrink-0 gap-x-8 gap-y-3 text-sm sm:grid-cols-3 lg:text-right">
            <div>
              <dt className="text-muted-foreground">Employee code</dt>
              <dd className="font-semibold tabular-nums">{profile.code}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Joined</dt>
              <dd className="font-semibold tabular-nums">{profile.joined}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Reporting to</dt>
              <dd className="font-semibold">{profile.reportingTo}</dd>
            </div>
          </dl>
        </div>
        <div className="space-y-2 border-t pt-4">
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="font-medium">Profile completion</span>
            <span className="tabular-nums text-muted-foreground">{profile.completionPercent}%</span>
          </div>
          <ProgressBar value={profile.completionPercent} label="Profile completion" />
        </div>
      </CardContent>
    </Card>
  );
}
