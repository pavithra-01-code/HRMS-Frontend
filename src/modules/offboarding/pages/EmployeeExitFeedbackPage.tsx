import { useEffect, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardList, Eye } from 'lucide-react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import {
  answersFromPayload,
  answersToPayload,
  validateFeedbackAnswers,
  type FeedbackAnswersMap,
} from '@/modules/offboarding/utils/exitFeedbackResponseValidation';
import { formatDay } from '@/roles/common/hrms/statusLabel';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type { MyExitFeedbackAssignmentDetail } from '@/services/hrms/exitFeedbackForms';
import { growthApi, workspaceKeys } from '@/services/hrms/workspace';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

type ShellProps = { title: string; description?: string; children: ReactNode };

function statusTone(status: string) {
  if (status === 'Finalized' || status === 'Submitted' || status === 'Reviewed') return 'success' as const;
  if (status === 'Draft') return 'warning' as const;
  return 'info' as const;
}

function FeedbackAnswerForm({
  detail,
  answers,
  setAnswers,
  readOnly,
}: {
  detail: MyExitFeedbackAssignmentDetail;
  answers: FeedbackAnswersMap;
  setAnswers: (next: FeedbackAnswersMap) => void;
  readOnly: boolean;
}) {
  const version = detail.formVersion;
  const setValue = (questionId: string, value: FeedbackAnswersMap[string]) => {
    setAnswers({ ...answers, [questionId]: value });
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="text-lg font-semibold">{version.name}</p>
        {version.description ? (
          <p className="mt-1 text-sm text-muted-foreground">{version.description}</p>
        ) : null}
        <p className="mt-1 text-xs text-muted-foreground">
          Version {version.versionNumber} · {detail.status}
          {detail.submittedAt ? ` · Submitted ${formatDay(detail.submittedAt.slice(0, 10))}` : ''}
        </p>
      </div>
      <ol className="space-y-4">
        {version.questions.map((question, index) => (
          <li key={question.id} className="rounded-xl border bg-card p-4">
            <p className="text-sm font-medium">
              {index + 1}. {question.questionText}
              {question.isRequired ? <span className="text-destructive"> *</span> : null}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{question.questionType}</p>

            {question.questionType === 'Rating' ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {Array.from(
                  { length: (question.ratingMax ?? 5) - (question.ratingMin ?? 1) + 1 },
                  (_, i) => (question.ratingMin ?? 1) + i,
                ).map((value) => {
                  const selected = answers[question.id] === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      disabled={readOnly}
                      className={cn(
                        'inline-flex size-9 items-center justify-center rounded-full border text-xs font-medium transition',
                        selected
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'hover:bg-muted',
                        readOnly && 'opacity-70',
                      )}
                      onClick={() => setValue(question.id, value)}
                    >
                      {value}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {question.questionType === 'SingleChoice' ? (
              <RadioGroup
                className="mt-3 gap-2"
                value={typeof answers[question.id] === 'string' ? String(answers[question.id]) : ''}
                onValueChange={(value) => setValue(question.id, value)}
                disabled={readOnly}
              >
                {question.options.map((option) => {
                  const inputId = `${question.id}-${option.id}`;
                  return (
                    <label
                      key={option.id}
                      htmlFor={inputId}
                      className="flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm hover:bg-muted/40"
                    >
                      <RadioGroupItem id={inputId} value={option.id} disabled={readOnly} />
                      <span>{option.label}</span>
                    </label>
                  );
                })}
              </RadioGroup>
            ) : null}

            {question.questionType === 'MultipleChoice' ? (
              <ul className="mt-3 space-y-2">
                {question.options.map((option) => {
                  const selected = Array.isArray(answers[question.id])
                    ? (answers[question.id] as string[]).includes(option.id)
                    : false;
                  const inputId = `${question.id}-${option.id}`;
                  return (
                    <li key={option.id}>
                      <label
                        htmlFor={inputId}
                        className="flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm hover:bg-muted/40"
                      >
                        <Checkbox
                          id={inputId}
                          checked={selected}
                          disabled={readOnly}
                          className="rounded-full"
                          onCheckedChange={(checked) => {
                            const current = Array.isArray(answers[question.id])
                              ? [...(answers[question.id] as string[])]
                              : [];
                            const next = checked === true
                              ? [...current, option.id]
                              : current.filter((id) => id !== option.id);
                            setValue(question.id, next);
                          }}
                        />
                        <span>{option.label}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            ) : null}

            {question.questionType === 'ShortText' ? (
              <Input
                className="mt-3"
                disabled={readOnly}
                value={typeof answers[question.id] === 'string' ? String(answers[question.id]) : ''}
                onChange={(e) => setValue(question.id, e.target.value)}
              />
            ) : null}
            {question.questionType === 'LongText' ? (
              <Textarea
                className="mt-3"
                rows={3}
                disabled={readOnly}
                value={typeof answers[question.id] === 'string' ? String(answers[question.id]) : ''}
                onChange={(e) => setValue(question.id, e.target.value)}
              />
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Employee Offboard → Feedback Form (Phase 4D draft/submit). */
export function EmployeeExitFeedbackPage({
  Shell,
  Section,
}: {
  Shell: (props: ShellProps) => ReactNode;
  Section: (props: {
    title: string;
    description?: string;
    action?: ReactNode;
    children: ReactNode;
  }) => ReactNode;
}) {
  const queryClient = useQueryClient();
  const [openId, setOpenId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<FeedbackAnswersMap>({});

  const list = useQuery({
    queryKey: [...workspaceKeys.exit, 'feedback-assignments'] as const,
    queryFn: growthApi.myFeedbackAssignments,
  });

  const detail = useQuery({
    queryKey: [...workspaceKeys.exit, 'feedback-assignment', openId] as const,
    queryFn: () => growthApi.myFeedbackAssignment(openId!),
    enabled: !!openId,
  });

  useEffect(() => {
    if (detail.data) setAnswers(answersFromPayload(detail.data.answers));
  }, [detail.data]);

  const readOnly =
    !!detail.data &&
    !['Assigned', 'Draft'].includes(detail.data.status);

  const saveDraft = useMutation({
    mutationFn: async () => {
      if (!openId || !detail.data) throw new Error('Open a form first.');
      const error = validateFeedbackAnswers(detail.data.formVersion.questions, answers, false);
      if (error) throw new Error(error);
      return growthApi.saveFeedbackDraft(openId, { answers: answersToPayload(answers) });
    },
    onSuccess: async () => {
      notify.success('Draft saved');
      await queryClient.invalidateQueries({ queryKey: workspaceKeys.exit });
    },
    onError: (error) => notify.error(error, 'Could not save draft'),
  });

  const submit = useMutation({
    mutationFn: async () => {
      if (!openId || !detail.data) throw new Error('Open a form first.');
      const error = validateFeedbackAnswers(detail.data.formVersion.questions, answers, true);
      if (error) throw new Error(error);
      return growthApi.submitFeedback(openId, { answers: answersToPayload(answers) });
    },
    onSuccess: async () => {
      notify.success('Feedback submitted');
      await queryClient.invalidateQueries({ queryKey: workspaceKeys.exit });
    },
    onError: (error) => notify.error(error, 'Could not submit feedback'),
  });

  const items = list.data ?? [];
  const busy = saveDraft.isPending || submit.isPending;

  return (
    <Shell
      title="Feedback Form"
      description="Answer exit feedback forms assigned to your offboarding case."
    >
      <Section title="Assigned forms" description="Save a draft anytime, then submit when complete.">
        {list.isLoading ? <LoadingState variant="rows" /> : null}
        {list.isError ? <PageNotice tone="danger">{getErrorMessage(list.error)}</PageNotice> : null}
        {!list.isLoading && !list.isError && items.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No feedback form assigned"
            description="When HR assigns an exit feedback form to your case, it will appear here."
          />
        ) : null}
        {items.length > 0 ? (
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">Form</th>
                  <th className="px-3 py-2">Assigned</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr key={row.id} className="border-t">
                    <td className="px-3 py-2">
                      <p className="font-medium">{row.formName}</p>
                      <p className="text-xs text-muted-foreground">
                        {row.caseNumber} · v{row.formVersionNumber}
                      </p>
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {formatDay(row.assignedAt.slice(0, 10))}
                    </td>
                    <td className="px-3 py-2">
                      <StatusBadge label={row.status} tone={statusTone(row.status)} />
                    </td>
                    <td className="px-3 py-2">
                      <Button type="button" size="sm" variant="outline" onClick={() => setOpenId(row.id)}>
                        <Eye className="size-4" aria-hidden />
                        {['Assigned', 'Draft'].includes(row.status) ? 'Answer' : 'View'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </Section>

      <CompactFormSheet
        open={!!openId}
        onOpenChange={(next) => {
          if (!next) setOpenId(null);
        }}
        title={readOnly ? 'Submitted feedback' : 'Answer feedback form'}
        description={
          readOnly
            ? 'Your responses are locked after submission.'
            : 'Save a draft or submit when all required questions are answered.'
        }
        width="xl"
        footer={
          <>
            <Button type="button" variant="outline" disabled={busy} onClick={() => setOpenId(null)}>
              Close
            </Button>
            {!readOnly ? (
              <>
                <Button type="button" variant="outline" disabled={busy} onClick={() => saveDraft.mutate()}>
                  Save draft
                </Button>
                <Button type="button" disabled={busy} onClick={() => submit.mutate()}>
                  Submit
                </Button>
              </>
            ) : null}
          </>
        }
      >
        {detail.isLoading ? <LoadingState variant="rows" /> : null}
        {detail.isError ? <PageNotice tone="danger">{getErrorMessage(detail.error)}</PageNotice> : null}
        {detail.data ? (
          <FeedbackAnswerForm
            detail={detail.data}
            answers={answers}
            setAnswers={setAnswers}
            readOnly={readOnly}
          />
        ) : null}
      </CompactFormSheet>
    </Shell>
  );
}
