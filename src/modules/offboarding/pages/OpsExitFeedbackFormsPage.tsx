import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ClipboardList,
  Eye,
  GripVertical,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
  UserPlus,
} from 'lucide-react';

import {
  CompactFormSheet,
  CompactSummaryCard,
} from '@/components/common/CompactFormSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { LifecycleOpsShell } from '@/modules/lifecycle-ops/components/LifecycleOpsShell';
import {
  emptyQuestion,
  isChoiceType,
  QUESTION_TYPES,
  validateExitFeedbackForm,
} from '@/modules/offboarding/utils/exitFeedbackFormValidation';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  exitFeedbackFormKeys,
  exitFeedbackFormsApi,
  type ExitFeedbackEligibleCase,
  type ExitFeedbackFormDetail,
  type ExitFeedbackFormListItem,
  type ExitFeedbackFormVersionDetail,
  type ExitFeedbackHrReview,
  type ExitFeedbackQuestionType,
  type UpsertExitFeedbackForm,
} from '@/services/hrms/exitFeedbackForms';
import { answersFromPayload } from '@/modules/offboarding/utils/exitFeedbackResponseValidation';
import { notify } from '@/services/notification/toast.service';
import { formatDay } from '@/roles/common/hrms/statusLabel';
import { cn } from '@/utils/cn';

type EditorState = UpsertExitFeedbackForm & { formId?: string };

function assignmentStatusTone(status: string) {
  if (status === 'Submitted') return 'warning' as const;
  if (status === 'Reviewed' || status === 'Finalized') return 'success' as const;
  if (status === 'Draft') return 'info' as const;
  return 'neutral' as const;
}

function toEditor(detail: ExitFeedbackFormDetail): EditorState {
  const version = detail.activeDraft ?? detail.latestPublished;
  return {
    formId: detail.id,
    name: detail.name,
    description: detail.description ?? '',
    questions: (version?.questions ?? []).map((question, index) => ({
      questionKey: question.questionKey,
      questionType: question.questionType,
      questionText: question.questionText,
      isRequired: question.isRequired,
      displayOrder: question.displayOrder ?? index,
      options: question.options?.length
        ? question.options
        : [
            { id: crypto.randomUUID(), label: 'Option 1' },
            { id: crypto.randomUUID(), label: 'Option 2' },
          ],
      ratingMin: question.ratingMin ?? 1,
      ratingMax: question.ratingMax ?? 5,
      ratingMinLabel: question.ratingMinLabel ?? 'Poor',
      ratingMaxLabel: question.ratingMaxLabel ?? 'Excellent',
    })),
  };
}

/** Local-only interactive preview — answers are not submitted. */
function PreviewPane({ version }: { version: ExitFeedbackFormVersionDetail }) {
  const [singleChoice, setSingleChoice] = useState<Record<string, string>>({});
  const [multiChoice, setMultiChoice] = useState<Record<string, string[]>>({});
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [textAnswers, setTextAnswers] = useState<Record<string, string>>({});

  const toggleMulti = (questionId: string, optionId: string) => {
    setMultiChoice((prev) => {
      const current = prev[questionId] ?? [];
      const next = current.includes(optionId)
        ? current.filter((id) => id !== optionId)
        : [...current, optionId];
      return { ...prev, [questionId]: next };
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="text-lg font-semibold">{version.name}</p>
        {version.description ? (
          <p className="mt-1 text-sm text-muted-foreground">{version.description}</p>
        ) : null}
        <p className="mt-1 text-xs text-muted-foreground">
          Version {version.versionNumber} · {version.status} · Preview only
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
              <div className="mt-3 space-y-2">
                <div className="flex flex-wrap gap-2">
                  {Array.from(
                    { length: (question.ratingMax ?? 5) - (question.ratingMin ?? 1) + 1 },
                    (_, i) => (question.ratingMin ?? 1) + i,
                  ).map((value) => {
                    const selected = ratings[question.id] === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        className={cn(
                          'inline-flex size-9 items-center justify-center rounded-full border text-xs font-medium transition',
                          selected
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'hover:bg-muted',
                        )}
                        aria-pressed={selected}
                        onClick={() =>
                          setRatings((prev) => ({ ...prev, [question.id]: value }))
                        }
                      >
                        {value}
                      </button>
                    );
                  })}
                </div>
                {(question.ratingMinLabel || question.ratingMaxLabel) && (
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{question.ratingMinLabel}</span>
                    <span>{question.ratingMaxLabel}</span>
                  </div>
                )}
              </div>
            ) : null}

            {question.questionType === 'SingleChoice' ? (
              <RadioGroup
                className="mt-3 gap-2"
                value={singleChoice[question.id] ?? ''}
                onValueChange={(value) =>
                  setSingleChoice((prev) => ({ ...prev, [question.id]: value }))
                }
              >
                {question.options.map((option) => {
                  const inputId = `preview-${question.id}-${option.id}`;
                  return (
                    <label
                      key={option.id}
                      htmlFor={inputId}
                      className="flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm hover:bg-muted/40"
                    >
                      <RadioGroupItem id={inputId} value={option.id} />
                      <span>{option.label}</span>
                    </label>
                  );
                })}
              </RadioGroup>
            ) : null}

            {question.questionType === 'MultipleChoice' ? (
              <ul className="mt-3 space-y-2">
                {question.options.map((option) => {
                  const inputId = `preview-${question.id}-${option.id}`;
                  const checked = (multiChoice[question.id] ?? []).includes(option.id);
                  return (
                    <li key={option.id}>
                      <label
                        htmlFor={inputId}
                        className="flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm hover:bg-muted/40"
                      >
                        <Checkbox
                          id={inputId}
                          checked={checked}
                          className="rounded-full"
                          onCheckedChange={() => toggleMulti(question.id, option.id)}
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
                placeholder="Your answer"
                value={textAnswers[question.id] ?? ''}
                onChange={(e) =>
                  setTextAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))
                }
              />
            ) : null}
            {question.questionType === 'LongText' ? (
              <Textarea
                className="mt-3"
                rows={3}
                placeholder="Your answer"
                value={textAnswers[question.id] ?? ''}
                onChange={(e) =>
                  setTextAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))
                }
              />
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** HR / Super Admin — Exit Feedback Form Builder (Phase 4B). */
export default function OpsExitFeedbackFormsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('__all');
  const [assignmentStatusFilter, setAssignmentStatusFilter] = useState('__all');
  const [page, setPage] = useState(1);
  const [editorOpen, setEditorOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [preview, setPreview] = useState<ExitFeedbackFormVersionDetail | null>(null);
  const [editor, setEditor] = useState<EditorState>({
    name: '',
    description: '',
    questions: [emptyQuestion(0)],
  });
  const [readOnly, setReadOnly] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignForm, setAssignForm] = useState<ExitFeedbackFormListItem | null>(null);
  const [assignCaseId, setAssignCaseId] = useState('');
  const [assignCaseSearch, setAssignCaseSearch] = useState('');
  const [assignVersionId, setAssignVersionId] = useState('');
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [hrNotes, setHrNotes] = useState('');

  const filters = useMemo(
    () => ({
      pageNumber: page,
      pageSize: 20,
      searchTerm: search.trim() || undefined,
      status: statusFilter === '__all' ? undefined : statusFilter,
    }),
    [page, search, statusFilter],
  );

  const list = useQuery({
    queryKey: exitFeedbackFormKeys.list(filters),
    queryFn: () => exitFeedbackFormsApi.list(filters),
  });

  const assignmentFilters = useMemo(
    () => ({
      pageNumber: 1,
      pageSize: 50,
      status: assignmentStatusFilter === '__all' ? undefined : assignmentStatusFilter,
    }),
    [assignmentStatusFilter],
  );

  const assignments = useQuery({
    queryKey: exitFeedbackFormKeys.assignments(assignmentFilters),
    queryFn: () => exitFeedbackFormsApi.listAssignments(assignmentFilters),
    refetchOnMount: 'always',
    staleTime: 0,
  });

  const review = useQuery({
    queryKey: [...exitFeedbackFormKeys.all, 'review', reviewId] as const,
    queryFn: () => exitFeedbackFormsApi.review(reviewId!),
    enabled: !!reviewId,
  });

  useEffect(() => {
    if (review.data) setHrNotes(review.data.internalHrNotes ?? '');
  }, [review.data]);

  const eligibleFilters = useMemo(
    () => ({ pageNumber: 1, pageSize: 50, searchTerm: assignCaseSearch.trim() || undefined }),
    [assignCaseSearch],
  );

  const eligibleCases = useQuery({
    queryKey: exitFeedbackFormKeys.eligibleCases(eligibleFilters),
    queryFn: () => exitFeedbackFormsApi.eligibleCases(eligibleFilters),
    enabled: assignOpen,
  });

  const assignFormDetail = useQuery({
    queryKey: exitFeedbackFormKeys.detail(assignForm?.id ?? ''),
    queryFn: () => exitFeedbackFormsApi.get(assignForm!.id),
    enabled: assignOpen && !!assignForm?.id,
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: exitFeedbackFormKeys.all });
  };

  const save = useMutation({
    mutationFn: async () => {
      const payload: UpsertExitFeedbackForm = {
        name: editor.name,
        description: editor.description || null,
        questions: editor.questions.map((question, index) => ({
          ...question,
          displayOrder: index,
          options: isChoiceType(question.questionType) ? question.options : [],
        })),
      };
      const error = validateExitFeedbackForm(payload);
      if (error) throw new Error(error);
      if (editor.formId) return exitFeedbackFormsApi.updateDraft(editor.formId, payload);
      return exitFeedbackFormsApi.create(payload);
    },
    onSuccess: async (data) => {
      notify.success('Draft saved');
      setEditor(toEditor(data));
      setReadOnly(false);
      await refresh();
    },
    onError: (error) => notify.error(error, 'Could not save draft'),
  });

  const publish = useMutation({
    mutationFn: async () => {
      if (!editor.formId) {
        const created = await save.mutateAsync();
        return exitFeedbackFormsApi.publish(created.id);
      }
      const error = validateExitFeedbackForm({
        name: editor.name,
        description: editor.description,
        questions: editor.questions,
      });
      if (error) throw new Error(error);
      await exitFeedbackFormsApi.updateDraft(editor.formId, {
        name: editor.name,
        description: editor.description || null,
        questions: editor.questions.map((question, index) => ({
          ...question,
          displayOrder: index,
          options: isChoiceType(question.questionType) ? question.options : [],
        })),
      });
      return exitFeedbackFormsApi.publish(editor.formId);
    },
    onSuccess: async (data) => {
      notify.success('Form published');
      setEditor(toEditor(data));
      setReadOnly(true);
      setEditorOpen(false);
      await refresh();
    },
    onError: (error) => notify.error(error, 'Could not publish form'),
  });

  const newDraft = useMutation({
    mutationFn: (id: string) => exitFeedbackFormsApi.newDraft(id),
    onSuccess: async (data) => {
      notify.success('New draft created from published form');
      setEditor(toEditor(data));
      setReadOnly(false);
      setEditorOpen(true);
      await refresh();
    },
    onError: (error) => notify.error(error, 'Could not create draft'),
  });

  const publishRow = useMutation({
    mutationFn: (id: string) => exitFeedbackFormsApi.publish(id),
    onSuccess: async () => {
      notify.success('Form published');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Could not publish form'),
  });

  const assign = useMutation({
    mutationFn: async () => {
      if (!assignForm) throw new Error('Select a form first.');
      const selected = (eligibleCases.data?.items ?? []).find(
        (item: ExitFeedbackEligibleCase) => item.offboardingId === assignCaseId,
      );
      if (!selected) throw new Error('Select an eligible offboarding case.');
      const versionId =
        assignVersionId ||
        assignFormDetail.data?.latestPublished?.id ||
        assignFormDetail.data?.versions.find((item) => item.status === 'Published')?.id;
      if (!versionId) throw new Error('Select a published form version.');
      return exitFeedbackFormsApi.assign({
        offboardingId: selected.offboardingId,
        employeeId: selected.employeeId,
        formId: assignForm.id,
        formVersionId: versionId,
      });
    },
    onSuccess: async () => {
      notify.success('Feedback form assigned');
      setAssignOpen(false);
      setAssignForm(null);
      setAssignCaseId('');
      setAssignVersionId('');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Could not assign form'),
  });

  const openAssign = (row: ExitFeedbackFormListItem) => {
    setAssignForm(row);
    setAssignCaseId('');
    setAssignCaseSearch('');
    setAssignVersionId('');
    setAssignOpen(true);
  };

  const openReview = (assignmentId: string) => {
    setReviewId(assignmentId);
    setHrNotes('');
  };

  const saveHrNotes = useMutation({
    mutationFn: () => exitFeedbackFormsApi.saveReviewNotes(reviewId!, { internalHrNotes: hrNotes }),
    onSuccess: async (data: ExitFeedbackHrReview) => {
      notify.success('HR notes saved');
      setHrNotes(data.internalHrNotes ?? '');
      await refresh();
      await queryClient.invalidateQueries({ queryKey: [...exitFeedbackFormKeys.all, 'review', reviewId] });
    },
    onError: (error) => notify.error(error, 'Could not save HR notes'),
  });

  const markReviewed = useMutation({
    mutationFn: () => exitFeedbackFormsApi.markReviewed(reviewId!, { internalHrNotes: hrNotes }),
    onSuccess: async () => {
      notify.success('Marked as reviewed');
      await refresh();
      await queryClient.invalidateQueries({ queryKey: [...exitFeedbackFormKeys.all, 'review', reviewId] });
    },
    onError: (error) => notify.error(error, 'Could not mark reviewed'),
  });

  const finalizeReview = useMutation({
    mutationFn: () => exitFeedbackFormsApi.finalize(reviewId!, { internalHrNotes: hrNotes }),
    onSuccess: async () => {
      notify.success('Feedback finalized');
      await refresh();
      await queryClient.invalidateQueries({ queryKey: [...exitFeedbackFormKeys.all, 'review', reviewId] });
    },
    onError: (error) => notify.error(error, 'Could not finalize feedback'),
  });

  const openCreate = () => {
    setEditor({ name: '', description: '', questions: [emptyQuestion(0)] });
    setReadOnly(false);
    setEditorOpen(true);
  };

  const openForm = async (id: string) => {
    try {
      const detail = await exitFeedbackFormsApi.get(id);
      setEditor(toEditor(detail));
      setReadOnly(!detail.activeDraft);
      setEditorOpen(true);
    } catch (error) {
      notify.error(error, 'Could not load form');
    }
  };

  const openPreview = async (id?: string) => {
    try {
      if (id) {
        const detail = await exitFeedbackFormsApi.get(id);
        const version = detail.activeDraft ?? detail.latestPublished;
        if (!version) {
          notify.info('No version available to preview.');
          return;
        }
        setPreview(version);
      } else {
        const error = validateExitFeedbackForm({
          name: editor.name,
          description: editor.description,
          questions: editor.questions,
        });
        if (error) {
          notify.error(new Error(error), 'Preview unavailable');
          return;
        }
        setPreview({
          id: 'local-preview',
          versionNumber: 0,
          status: 'Draft',
          name: editor.name || 'Untitled form',
          description: editor.description,
          publishedDate: null,
          questions: editor.questions.map((question, index) => ({
            id: `q-${index}`,
            questionKey: question.questionKey || `key-${index}`,
            questionType: question.questionType,
            questionText: question.questionText,
            isRequired: question.isRequired,
            displayOrder: index,
            options: question.options ?? [],
            ratingMin: question.ratingMin,
            ratingMax: question.ratingMax,
            ratingMinLabel: question.ratingMinLabel,
            ratingMaxLabel: question.ratingMaxLabel,
          })),
        });
      }
      setPreviewOpen(true);
    } catch (error) {
      notify.error(error, 'Could not preview form');
    }
  };

  const items = list.data?.items ?? [];
  const totalPages = Math.max(1, Math.ceil((list.data?.totalCount ?? 0) / (list.data?.pageSize ?? 20)));
  const busy =
    save.isPending ||
    publish.isPending ||
    publishRow.isPending ||
    newDraft.isPending ||
    assign.isPending;

  const updateQuestion = (index: number, patch: Partial<EditorState['questions'][number]>) => {
    setEditor((prev) => ({
      ...prev,
      questions: prev.questions.map((question, i) => (i === index ? { ...question, ...patch } : question)),
    }));
  };

  return (
    <LifecycleOpsShell
      title="Feedback Forms"
      description="Create, preview, and publish exit feedback forms for offboarding."
      actions={
        <Button size="sm" type="button" onClick={openCreate}>
          <Plus className="size-4" aria-hidden />
          New form
        </Button>
      }
    >
      <p className="text-sm text-muted-foreground">
        People <span className="text-foreground">›</span> Offboarding{' '}
        <span className="text-foreground">›</span> Feedback Forms
      </p>

      <div className="space-y-3 rounded-xl border bg-card p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold">Assignments &amp; submissions</p>
            <p className="text-xs text-muted-foreground">
              Employee submission status appears here (not in the form template list below).
            </p>
          </div>
          <div className="inline-flex flex-wrap gap-1 rounded-xl border bg-card/70 p-1">
            {(['__all', 'Assigned', 'Draft', 'Submitted', 'Reviewed', 'Finalized'] as const).map(
              (value) => (
                <button
                  key={value}
                  type="button"
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                    assignmentStatusFilter === value
                      ? 'bg-primary/12 font-semibold text-primary shadow-sm'
                      : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                  )}
                  onClick={() => setAssignmentStatusFilter(value)}
                >
                  {value === '__all' ? 'All' : value}
                </button>
              ),
            )}
          </div>
        </div>
        {assignments.isLoading ? <LoadingState variant="rows" /> : null}
        {assignments.isError ? (
          <PageNotice tone="danger">{getErrorMessage(assignments.error)}</PageNotice>
        ) : null}
        {!assignments.isLoading && (assignments.data?.items.length ?? 0) === 0 ? (
          <p className="text-sm text-muted-foreground">
            No assignments yet. Publish a form, then use Assign on a template row.
          </p>
        ) : null}
        {(assignments.data?.items.length ?? 0) > 0 ? (
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">Employee</th>
                  <th className="px-3 py-2">Form</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Submitted</th>
                  <th className="px-3 py-2">Assigned</th>
                  <th className="px-3 py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {(assignments.data?.items ?? []).map((row) => (
                  <tr key={row.id} className="border-t">
                    <td className="px-3 py-2">
                      <p className="font-medium">{row.employeeName}</p>
                      <p className="text-xs text-muted-foreground">{row.caseNumber}</p>
                    </td>
                    <td className="px-3 py-2">
                      {row.formName}{' '}
                      <span className="text-xs text-muted-foreground">v{row.formVersionNumber}</span>
                    </td>
                    <td className="px-3 py-2">
                      <StatusBadge label={row.status} tone={assignmentStatusTone(row.status)} />
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {row.submittedAt ? formatDay(row.submittedAt.slice(0, 10)) : '—'}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {formatDay(row.assignedAt.slice(0, 10))}
                    </td>
                    <td className="px-3 py-2">
                      <Button type="button" size="sm" variant="outline" onClick={() => openReview(row.id)}>
                        {row.status === 'Submitted' || row.status === 'Reviewed' ? 'Review' : 'View'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>

      <p className="text-sm font-semibold">Form templates</p>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex flex-wrap gap-1 rounded-xl border bg-card/70 p-1">
          {(['__all', 'Draft', 'Published'] as const).map((value) => (
            <button
              key={value}
              type="button"
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                statusFilter === value
                  ? 'bg-primary/12 font-semibold text-primary shadow-sm'
                  : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
              )}
              onClick={() => {
                setStatusFilter(value);
                setPage(1);
              }}
            >
              {value === '__all' ? 'All' : value}
            </button>
          ))}
        </div>
        <div className="relative min-w-[240px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search forms…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            aria-label="Search feedback forms"
          />
        </div>
      </div>

      {list.isLoading ? <LoadingState variant="rows" /> : null}
      {list.isError ? (
        <PageNotice tone="danger">
          {getErrorMessage(list.error)}
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="ml-3"
            onClick={() => void list.refetch()}
          >
            Retry
          </Button>
        </PageNotice>
      ) : null}
      {!list.isLoading && !list.isError && items.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No feedback forms yet"
          description="Create a draft form, add questions, preview it, then publish when ready."
        />
      ) : null}

      {items.length > 0 ? (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Draft</th>
                <th className="px-3 py-2">Published</th>
                <th className="px-3 py-2">Updated</th>
                <th className="px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={row.id} className="border-t">
                  <td className="px-3 py-2">
                    <p className="font-medium">{row.name}</p>
                    <p className="text-xs text-muted-foreground">{row.description || '—'}</p>
                  </td>
                  <td className="px-3 py-2">
                    <StatusBadge
                      label={row.status}
                      tone={row.status === 'Published' ? 'success' : 'warning'}
                    />
                  </td>
                  <td className="px-3 py-2 tabular-nums text-muted-foreground">
                    {row.activeDraftVersionNumber ? `v${row.activeDraftVersionNumber}` : '—'}
                  </td>
                  <td className="px-3 py-2 tabular-nums text-muted-foreground">
                    {row.latestPublishedVersionNumber ? `v${row.latestPublishedVersionNumber}` : '—'}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">
                    {formatDay((row.modifiedDate || row.createdDate).slice(0, 10))}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="gap-1.5"
                        onClick={() => void openPreview(row.id)}
                        aria-label={`View ${row.name}`}
                      >
                        <Eye className="size-4" aria-hidden />
                        View
                      </Button>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="outline"
                        onClick={() => void openForm(row.id)}
                        aria-label={`Edit ${row.name}`}
                        title="Edit"
                      >
                        <Pencil className="size-4" />
                      </Button>
                      {row.latestPublishedVersionNumber ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="gap-1.5"
                          disabled={busy}
                          onClick={() => openAssign(row)}
                        >
                          <UserPlus className="size-4" aria-hidden />
                          Assign
                        </Button>
                      ) : null}
                      {row.activeDraftVersionNumber ? (
                        <Button
                          type="button"
                          size="sm"
                          className="gap-1.5 bg-amber-500 text-white hover:bg-amber-500/90"
                          disabled={busy}
                          onClick={() => publishRow.mutate(row.id)}
                        >
                          <Send className="size-4" aria-hidden />
                          Publish
                        </Button>
                      ) : null}
                      {!row.activeDraftVersionNumber && row.latestPublishedVersionNumber ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => newDraft.mutate(row.id)}
                        >
                          New draft
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2 text-sm text-muted-foreground">
            <p>
              Showing {(page - 1) * 20 + 1}–{Math.min(page * 20, list.data?.totalCount ?? 0)} of{' '}
              {list.data?.totalCount ?? 0}
            </p>
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <CompactFormSheet
        open={editorOpen}
        onOpenChange={setEditorOpen}
        title={editor.formId ? 'Edit feedback form' : 'New feedback form'}
        description={
          readOnly
            ? 'Published versions are immutable. Create a new draft to make changes.'
            : 'Build questions, save as draft, preview, then publish.'
        }
        width="2xl"
        summary={
          <CompactSummaryCard
            icon={<ClipboardList className="size-5" />}
            title={editor.name || 'Untitled form'}
            subtitle={readOnly ? 'Read-only published view' : 'Draft editor'}
          />
        }
        footer={
          <>
            <Button type="button" variant="outline" disabled={busy} onClick={() => setEditorOpen(false)}>
              Close
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => void openPreview()}>
              <Eye className="size-4" aria-hidden />
              Preview
            </Button>
            {!readOnly ? (
              <>
                <Button type="button" variant="outline" disabled={busy} onClick={() => save.mutate()}>
                  Save as Draft
                </Button>
                <Button type="button" disabled={busy} onClick={() => publish.mutate()}>
                  Publish
                </Button>
              </>
            ) : editor.formId ? (
              <Button type="button" disabled={busy} onClick={() => newDraft.mutate(editor.formId!)}>
                New draft from published
              </Button>
            ) : null}
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ff-name">Form name</Label>
            <Input
              id="ff-name"
              value={editor.name}
              disabled={readOnly || busy}
              onChange={(e) => setEditor((prev) => ({ ...prev, name: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ff-desc">Description</Label>
            <Textarea
              id="ff-desc"
              rows={2}
              value={editor.description ?? ''}
              disabled={readOnly || busy}
              onChange={(e) => setEditor((prev) => ({ ...prev, description: e.target.value }))}
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold">Questions</p>
            {!readOnly ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  setEditor((prev) => ({
                    ...prev,
                    questions: [...prev.questions, emptyQuestion(prev.questions.length)],
                  }))
                }
              >
                <Plus className="size-4" aria-hidden />
                Add question
              </Button>
            ) : null}
          </div>

          <div className="space-y-3">
            {editor.questions.map((question, index) => (
              <div key={question.questionKey || index} className="rounded-xl border bg-muted/20 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                    <GripVertical className="size-3.5" aria-hidden />
                    Question {index + 1}
                  </p>
                  {!readOnly ? (
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      disabled={busy || editor.questions.length <= 1}
                      onClick={() =>
                        setEditor((prev) => ({
                          ...prev,
                          questions: prev.questions.filter((_, i) => i !== index),
                        }))
                      }
                      aria-label={`Delete question ${index + 1}`}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  ) : null}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>Question text</Label>
                    <Input
                      value={question.questionText}
                      disabled={readOnly || busy}
                      onChange={(e) => updateQuestion(index, { questionText: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Type</Label>
                    <Select
                      value={question.questionType}
                      disabled={readOnly || busy}
                      onValueChange={(value) =>
                        updateQuestion(index, { questionType: value as ExitFeedbackQuestionType })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {QUESTION_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end gap-2 pb-1">
                    <Checkbox
                      checked={question.isRequired}
                      disabled={readOnly || busy}
                      onCheckedChange={(checked) =>
                        updateQuestion(index, { isRequired: checked === true })
                      }
                      id={`req-${index}`}
                    />
                    <Label htmlFor={`req-${index}`}>Required</Label>
                  </div>
                </div>

                {isChoiceType(question.questionType) ? (
                  <div className="mt-3 space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">Options</p>
                    {(question.options ?? []).map((option, optionIndex) => (
                      <div key={option.id} className="flex gap-2">
                        <Input
                          value={option.label}
                          disabled={readOnly || busy}
                          onChange={(e) => {
                            const next = [...(question.options ?? [])];
                            next[optionIndex] = { ...option, label: e.target.value };
                            updateQuestion(index, { options: next });
                          }}
                        />
                        {!readOnly ? (
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="ghost"
                            disabled={(question.options?.length ?? 0) <= 2}
                            onClick={() =>
                              updateQuestion(index, {
                                options: (question.options ?? []).filter((_, i) => i !== optionIndex),
                              })
                            }
                            aria-label="Remove option"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        ) : null}
                      </div>
                    ))}
                    {!readOnly ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          updateQuestion(index, {
                            options: [
                              ...(question.options ?? []),
                              { id: crypto.randomUUID(), label: `Option ${(question.options?.length ?? 0) + 1}` },
                            ],
                          })
                        }
                      >
                        Add option
                      </Button>
                    ) : null}
                  </div>
                ) : null}

                {question.questionType === 'Rating' ? (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Min</Label>
                      <Input
                        type="number"
                        value={question.ratingMin ?? 1}
                        disabled={readOnly || busy}
                        onChange={(e) => updateQuestion(index, { ratingMin: Number(e.target.value) })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Max</Label>
                      <Input
                        type="number"
                        value={question.ratingMax ?? 5}
                        disabled={readOnly || busy}
                        onChange={(e) => updateQuestion(index, { ratingMax: Number(e.target.value) })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Min label</Label>
                      <Input
                        value={question.ratingMinLabel ?? ''}
                        disabled={readOnly || busy}
                        onChange={(e) => updateQuestion(index, { ratingMinLabel: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Max label</Label>
                      <Input
                        value={question.ratingMaxLabel ?? ''}
                        disabled={readOnly || busy}
                        onChange={(e) => updateQuestion(index, { ratingMaxLabel: e.target.value })}
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </CompactFormSheet>

      <CompactFormSheet
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        title="Form preview"
        description="Employee-facing preview of the current questions."
        width="xl"
        footer={
          <Button type="button" variant="outline" onClick={() => setPreviewOpen(false)}>
            Close
          </Button>
        }
      >
        {preview ? (
          <PreviewPane key={preview.id} version={preview} />
        ) : (
          <LoadingState variant="rows" />
        )}
      </CompactFormSheet>

      <CompactFormSheet
        open={assignOpen}
        onOpenChange={(open) => {
          setAssignOpen(open);
          if (!open) {
            setAssignForm(null);
            setAssignCaseId('');
            setAssignVersionId('');
          }
        }}
        title="Assign feedback form"
        description="Assign a published version to an eligible offboarding case. The employee can view it under Offboard → Feedback Form."
        width="xl"
        summary={
          <CompactSummaryCard
            icon={<UserPlus className="size-5" />}
            title={assignForm?.name || 'Select form'}
            subtitle="Published version only"
          />
        }
        footer={
          <>
            <Button type="button" variant="outline" disabled={busy} onClick={() => setAssignOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={busy || !assignCaseId || (!assignVersionId && !assignFormDetail.data?.latestPublished)}
              onClick={() => assign.mutate()}
            >
              Assign form
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Published version</Label>
            {assignFormDetail.isLoading ? <LoadingState variant="rows" /> : null}
            <Select
              value={
                assignVersionId ||
                assignFormDetail.data?.latestPublished?.id ||
                ''
              }
              onValueChange={setAssignVersionId}
              disabled={busy || assignFormDetail.isLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select published version" />
              </SelectTrigger>
              <SelectContent>
                {(assignFormDetail.data?.versions ?? [])
                  .filter((item) => item.status === 'Published')
                  .map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      v{item.versionNumber} · {item.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="assign-case-search">Search eligible cases</Label>
            <Input
              id="assign-case-search"
              placeholder="Case number or employee…"
              value={assignCaseSearch}
              onChange={(e) => setAssignCaseSearch(e.target.value)}
            />
          </div>
          {eligibleCases.isLoading ? <LoadingState variant="rows" /> : null}
          {eligibleCases.isError ? (
            <PageNotice tone="danger">{getErrorMessage(eligibleCases.error)}</PageNotice>
          ) : null}
          {!eligibleCases.isLoading && (eligibleCases.data?.items.length ?? 0) === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No eligible cases"
              description="Approved/active offboarding cases without an assigned feedback form will appear here."
            />
          ) : null}
          <ul className="space-y-2">
            {(eligibleCases.data?.items ?? []).map((item) => {
              const selected = assignCaseId === item.offboardingId;
              return (
                <li key={item.offboardingId}>
                  <button
                    type="button"
                    className={cn(
                      'w-full rounded-xl border px-3 py-2 text-left text-sm transition',
                      selected ? 'border-primary bg-primary/10' : 'hover:bg-muted/40',
                    )}
                    onClick={() => setAssignCaseId(item.offboardingId)}
                  >
                    <p className="font-medium">
                      {item.employeeName}{' '}
                      <span className="text-xs font-normal text-muted-foreground">
                        {item.employeeCode || '—'}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.caseNumber} · {item.status}
                      {item.lastWorkingDate ? ` · LWD ${formatDay(item.lastWorkingDate.slice(0, 10))}` : ''}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </CompactFormSheet>

      <CompactFormSheet
        open={!!reviewId}
        onOpenChange={(open) => {
          if (!open) setReviewId(null);
        }}
        title="HR feedback review"
        description="Review submitted answers. HR notes are never shown to the employee."
        width="2xl"
        summary={
          <CompactSummaryCard
            icon={<ClipboardList className="size-5" />}
            title={review.data?.employeeName || 'Assignment'}
            subtitle={review.data ? `${review.data.caseNumber} · ${review.data.status}` : 'Loading…'}
          />
        }
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setReviewId(null)}>
              Close
            </Button>
            {review.data &&
            (review.data.status === 'Submitted' || review.data.status === 'Reviewed') ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  disabled={saveHrNotes.isPending || markReviewed.isPending || finalizeReview.isPending}
                  onClick={() => saveHrNotes.mutate()}
                >
                  Save notes
                </Button>
                {review.data.status === 'Submitted' ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={saveHrNotes.isPending || markReviewed.isPending || finalizeReview.isPending}
                    onClick={() => markReviewed.mutate()}
                  >
                    Mark reviewed
                  </Button>
                ) : null}
                <Button
                  type="button"
                  disabled={saveHrNotes.isPending || markReviewed.isPending || finalizeReview.isPending}
                  onClick={() => finalizeReview.mutate()}
                >
                  Finalize
                </Button>
              </>
            ) : null}
          </>
        }
      >
        {review.isLoading ? <LoadingState variant="rows" /> : null}
        {review.isError ? <PageNotice tone="danger">{getErrorMessage(review.error)}</PageNotice> : null}
        {review.data ? (
          <div className="space-y-4">
            <div className="rounded-xl border bg-muted/20 p-3 text-sm">
              <p>
                <span className="text-muted-foreground">Form:</span> {review.data.formName} v
                {review.data.formVersionNumber}
              </p>
              <p>
                <span className="text-muted-foreground">Assigned:</span>{' '}
                {formatDay(review.data.assignedAt.slice(0, 10))}
              </p>
              <p>
                <span className="text-muted-foreground">Submitted:</span>{' '}
                {review.data.submittedAt
                  ? formatDay(review.data.submittedAt.slice(0, 10))
                  : 'Not submitted'}
              </p>
            </div>
            <div className="space-y-3">
              <p className="text-sm font-semibold">Employee answers</p>
              {review.data.formVersion.questions.map((question, index) => {
                const map = answersFromPayload(review.data.answers);
                const value = map[question.id];
                let display = '—';
                if (typeof value === 'number') display = String(value);
                else if (typeof value === 'string') {
                  const option = question.options.find((item) => item.id === value);
                  display = option?.label ?? value;
                } else if (Array.isArray(value)) {
                  display = value
                    .map((id) => question.options.find((item) => item.id === id)?.label ?? id)
                    .join(', ');
                }
                return (
                  <div key={question.id} className="rounded-xl border p-3 text-sm">
                    <p className="font-medium">
                      {index + 1}. {question.questionText}
                    </p>
                    <p className="mt-1 text-muted-foreground">{display}</p>
                  </div>
                );
              })}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hr-notes">Internal HR notes</Label>
              <Textarea
                id="hr-notes"
                rows={4}
                value={hrNotes}
                disabled={review.data.status === 'Finalized'}
                onChange={(e) => setHrNotes(e.target.value)}
              />
            </div>
          </div>
        ) : null}
      </CompactFormSheet>
    </LifecycleOpsShell>
  );
}
