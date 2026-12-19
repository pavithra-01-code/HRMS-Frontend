import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GraduationCap } from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { Button } from '@/components/ui/button';
import { lifecycleTone } from '@/modules/lifecycle-ops/utils/status';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { workplaceApi, workplaceKeys } from '@/services/hrms/workplace';
import { notify } from '@/services/notification/toast.service';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';

function LearningScreen() {
  const queryClient = useQueryClient();
  const list = useQuery({ queryKey: [...workplaceKeys.all, 'training'], queryFn: workplaceApi.training });
  const enroll = useMutation({
    mutationFn: workplaceApi.enroll,
    onSuccess: async () => {
      notify.success('Enrolled');
      await queryClient.invalidateQueries({ queryKey: workplaceKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not enroll'),
  });

  const rows = list.data?.items ?? [];

  return (
    <MemberScreen title="My Training" description="Open programs and your enrollments.">
      {list.isLoading ? <LoadingState variant="rows" /> : null}
      {list.isError ? <PageNotice tone="danger">{getErrorMessage(list.error)}</PageNotice> : null}
      {rows.length === 0 && !list.isLoading ? (
        <EmptyState
          icon={GraduationCap}
          title="No training programs"
          description="When HR publishes a course, you can enroll from this page."
        />
      ) : (
        <ul className="divide-y rounded-xl border">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-medium">
                  {row.title} · {row.code}
                </p>
                <p className="text-sm text-muted-foreground">
                  {row.trainingType} · Starts {row.startDate}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge
                  label={row.enrolled ? row.enrollmentStatus || 'Enrolled' : row.status}
                  tone={lifecycleTone(row.enrolled ? row.enrollmentStatus : row.status)}
                />
                {!row.enrolled ? (
                  <Button type="button" size="sm" onClick={() => enroll.mutate(row.id)}>
                    Enroll
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </MemberScreen>
  );
}

export default memberOnly(LearningScreen, 'E-15', 'My Training');
