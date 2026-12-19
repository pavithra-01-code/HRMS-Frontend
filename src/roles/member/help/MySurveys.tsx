import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardList } from 'lucide-react';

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

function MySurveysScreen() {
  const queryClient = useQueryClient();
  const list = useQuery({ queryKey: [...workplaceKeys.all, 'surveys'], queryFn: workplaceApi.surveys });
  const respond = useMutation({
    mutationFn: workplaceApi.respondSurvey,
    onSuccess: async () => {
      notify.success('Response submitted');
      await queryClient.invalidateQueries({ queryKey: workplaceKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not submit'),
  });

  const rows = list.data?.items ?? [];

  return (
    <MemberScreen title="My Surveys" description="Open engagement surveys assigned to you.">
      {list.isLoading ? <LoadingState variant="rows" /> : null}
      {list.isError ? <PageNotice tone="danger">{getErrorMessage(list.error)}</PageNotice> : null}
      {rows.length === 0 && !list.isLoading ? (
        <EmptyState
          icon={ClipboardList}
          title="No surveys"
          description="Engagement surveys assigned to you will appear here."
        />
      ) : (
        <ul className="divide-y rounded-xl border">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-medium">{row.title}</p>
                <p className="text-sm text-muted-foreground">{row.description || '—'}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge label={row.responded ? 'Responded' : row.status} tone={lifecycleTone(row.status)} />
                {!row.responded && row.status === 'Open' ? (
                  <Button type="button" size="sm" onClick={() => respond.mutate(row.id)}>
                    Submit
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

export default memberOnly(MySurveysScreen, 'E-21', 'My Surveys');
