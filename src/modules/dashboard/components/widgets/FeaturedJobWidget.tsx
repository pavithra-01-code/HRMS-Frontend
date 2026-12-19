import { EllipsisVertical } from 'lucide-react';
import { Link } from 'react-router';

import { StatusBadge } from '@/components/common/StatusBadge';
import { UserAvatar } from '@/components/common/UserAvatar';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { DASHBOARD_LINKS } from '../../constants/dashboard.constants';
import { useOrganisationOverview } from '../../hooks/useDashboardData';

export default function FeaturedJobWidget() {
  const overview = useOrganisationOverview();
  const format = useFormatters();

  return (
    <Card className="h-full">
      <CardContent className="flex flex-1 flex-col">
        <QueryState query={overview} loading={<LoadingState rows={3} />}>
          {({ featuredJob: job }) => (
            <div className="flex flex-1 flex-col space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <StatusBadge
                  tone="neutral"
                  label={`Active until ${format.date(job.activeUntil)}`}
                  className="[&>span:first-child]:bg-success"
                />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="-mr-1.5 text-muted-foreground"
                      aria-label={`Options for ${job.title}`}
                    >
                      <EllipsisVertical />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link to={DASHBOARD_LINKS.recruitment}>
                        View all {format.number(job.applicants)} applicants
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-semibold">{job.title}</h3>
                <p className="text-[13px] leading-relaxed text-muted-foreground">{job.summary}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {job.tags.map((tag, index) =>
                  index === 0 ? (
                    <StatusBadge key={tag} tone="primary" label={tag} />
                  ) : (
                    <StatusBadge
                      key={tag}
                      tone="neutral"
                      dot={false}
                      label={tag}
                      className="border-border bg-transparent"
                    />
                  ),
                )}
              </div>
              <div className="mt-auto flex items-center gap-2.5 border-t pt-3.5">
                <UserAvatar name={job.topCandidate.fullName} src={job.topCandidate.avatarUrl} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold">{job.topCandidate.fullName}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    Top candidate · {job.topCandidate.stage}
                  </p>
                </div>
                <Button asChild variant="soft" size="sm">
                  <Link to={DASHBOARD_LINKS.recruitment}>Review</Link>
                </Button>
              </div>
            </div>
          )}
        </QueryState>
      </CardContent>
    </Card>
  );
}
