import { createColumnHelper } from '@tanstack/react-table';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { DeleteIconButton, TableRowIconActions } from '@/components/common/EditDeleteIconButtons';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  candidateOnboardingApi,
  candidateOnboardingKeys,
  companyLabel,
  type CandQuiz,
  type CandQuizQuestion,
  type CandTemplate,
  type CandTemplateVideo,
} from '@/services/hrms/candidateOnboardings';
import { notify } from '@/services/notification/toast.service';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { LifecycleOpsShell } from '../components/LifecycleOpsShell';
import { lifecycleTone } from '../utils/status';

const quizColumn = createColumnHelper<CandQuiz>();
const templateColumn = createColumnHelper<CandTemplate>();

function newId() {
  return crypto.randomUUID();
}

function blankQuestion(): CandQuizQuestion {
  const id = newId();
  return {
    id,
    text: '',
    correctOptionId: `${id}-o1`,
    options: [
      { id: `${id}-o1`, text: 'Option 1' },
      { id: `${id}-o2`, text: 'Option 2' },
    ],
  };
}

function blankVideo(): CandTemplateVideo {
  return { youtubeUrl: '', title: '', requiredWatchPercent: 80, displayOrder: 1 };
}

function youtubeOk(url: string) {
  return (
    /^[A-Za-z0-9_-]{11}$/.test(url.trim()) ||
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|shorts\/|live\/|v\/)|[?&]v=)([A-Za-z0-9_-]{11})/i.test(
      url,
    )
  );
}

export function QuizzesPage() {
  const queryClient = useQueryClient();
  const list = useQuery({
    queryKey: candidateOnboardingKeys.quizzes,
    queryFn: candidateOnboardingApi.quizzes,
  });
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<CandQuiz | null | 'new'>(null);
  const [pending, setPending] = useState<CandQuiz | null>(null);
  const rows = list.data ?? [];
  const needle = search.trim().toLowerCase();
  const visible = useMemo(
    () =>
      rows.filter((row) => {
        if (!needle) return true;
        return [
          row.title,
          row.policyTitle,
          companyLabel({
            name: row.organizationCompanyName,
            code: row.organizationCompanyCode,
          }),
        ]
          .join(' ')
          .toLowerCase()
          .includes(needle);
      }),
    [rows, needle],
  );

  const remove = useMutation({
    mutationFn: (id: string) => candidateOnboardingApi.deleteQuiz(id),
    onSuccess: async () => {
      notify.success('Quiz deleted');
      setPending(null);
      await queryClient.invalidateQueries({ queryKey: candidateOnboardingKeys.all });
    },
    onError: (error) => notify.error(error, 'Delete failed'),
  });

  const columns = useMemo(
    () => [
      quizColumn.accessor('title', {
        header: 'Quiz',
        meta: { label: 'Quiz' },
        enableHiding: false,
        cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
      }),
      quizColumn.accessor(
        (row) =>
          companyLabel({
            name: row.organizationCompanyName,
            code: row.organizationCompanyCode,
          }),
        {
          id: 'company',
          header: 'Company',
          meta: { label: 'Company' },
        },
      ),
      quizColumn.accessor((row) => row.policyTitle || 'No policy', {
        id: 'policy',
        header: 'Policy',
        meta: { label: 'Policy' },
      }),
      quizColumn.accessor('passingPercent', {
        header: 'Pass %',
        meta: { label: 'Pass %', cellClassName: 'tabular-nums' },
        cell: ({ getValue }) => `${getValue()}%`,
      }),
      quizColumn.accessor('maxAttempts', {
        header: 'Max attempts',
        meta: { label: 'Max attempts', cellClassName: 'tabular-nums' },
      }),
      quizColumn.accessor((row) => row.questions?.length ?? 0, {
        id: 'questions',
        header: 'Questions',
        meta: { label: 'Questions', cellClassName: 'tabular-nums' },
      }),
      quizColumn.accessor('isActive', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge
            label={getValue() ? 'Active' : 'Inactive'}
            tone={lifecycleTone(getValue() ? 'Active' : 'Inactive')}
          />
        ),
      }),
      quizColumn.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        enableSorting: false,
        cell: ({ row: { original } }) => {
          const openEdit = () => setEditing(original);
          return (
            <TableRowIconActions
              onView={openEdit}
              onEdit={openEdit}
              onDelete={() => setPending(original)}
            />
          );
        },
      }),
    ],
    [],
  );

  return (
    <LifecycleOpsShell
      title="Quizzes"
      description="Policy quizzes candidates take during onboarding."
      actions={
        <Button type="button" onClick={() => setEditing('new')}>
          <Plus />
          Add quiz
        </Button>
      }
    >
      {list.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(list.error)}
        </p>
      ) : (
        <DataTable
          columns={columns}
          data={visible}
          isLoading={list.isLoading}
          getRowId={(row) => row.id}
          empty={
            <EmptyState
              title="No quizzes"
              description="Create a policy quiz for candidate onboarding."
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput onSearch={setSearch} placeholder="Search name, code or email" />
              }
            />
          )}
        />
      )}
      {editing ? (
        <QuizBuilderDialog
          quiz={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
      <Dialog open={Boolean(pending)} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete quiz?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {pending?.title} will be removed from onboarding setup.
          </p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPending(null)}>
              Cancel
            </Button>
            <DeleteIconButton
              disabled={remove.isPending}
              onClick={() => pending && remove.mutate(pending.id)}
            />
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </LifecycleOpsShell>
  );
}

export function AddQuizPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const id = params.get('id');
  const existing = useQuery({
    queryKey: [...candidateOnboardingKeys.quizzes, id],
    queryFn: () => candidateOnboardingApi.quiz(id!),
    enabled: Boolean(id),
  });
  const close = () => navigate('/ops/onboard/quizzes');

  return (
    <LifecycleOpsShell title="Quizzes" description="Policy quizzes candidates take during onboarding.">
      {id && existing.isLoading ? <LoadingState variant="rows" /> : null}
      {id && existing.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(existing.error)}
        </p>
      ) : null}
      {(!id || existing.data) ? (
        <QuizBuilderDialog quiz={existing.data ?? null} onClose={close} />
      ) : null}
    </LifecycleOpsShell>
  );
}

function QuizBuilderDialog({ quiz, onClose }: { quiz: CandQuiz | null; onClose: () => void }) {
  return (
    <CompactFormSheet
      open
      onOpenChange={(open) => !open && onClose()}
      title={quiz ? 'Edit quiz' : 'Add quiz'}
      description="Link a quiz to a company policy, then add questions and a passing score."
      width="2xl"
    >
      <QuizBuilderForm quiz={quiz} onSaved={onClose} embedded />
    </CompactFormSheet>
  );
}

function QuizBuilderForm({
  quiz,
  onSaved,
  embedded,
}: {
  quiz: CandQuiz | null;
  onSaved: () => void;
  embedded?: boolean;
}) {
  const queryClient = useQueryClient();
  const lookups = useQuery({
    queryKey: candidateOnboardingKeys.lookups,
    queryFn: candidateOnboardingApi.lookups,
  });
  const policies = useQuery({
    queryKey: candidateOnboardingKeys.policies,
    queryFn: candidateOnboardingApi.policies,
  });
  const [companyId, setCompanyId] = useState(quiz?.organizationCompanyGuid ?? '');
  const [policyId, setPolicyId] = useState(quiz?.policyGuid ?? '');
  const [title, setTitle] = useState(quiz?.title ?? '');
  const [pass, setPass] = useState(Number(quiz?.passingPercent ?? 70));
  const [attempts, setAttempts] = useState(quiz?.maxAttempts ?? 3);
  const [instructions, setInstructions] = useState(quiz?.instructions ?? '');
  const [shuffleQ, setShuffleQ] = useState(quiz?.shuffleQuestions ?? true);
  const [shuffleO, setShuffleO] = useState(quiz?.shuffleOptions ?? true);
  const [showScore, setShowScore] = useState(quiz?.showScore ?? true);
  const [active, setActive] = useState(quiz?.isActive ?? true);
  const [questions, setQuestions] = useState<CandQuizQuestion[]>(
    quiz?.questions?.length ? quiz.questions : [blankQuestion()],
  );

  const companyPolicies = useMemo(
    () =>
      (policies.data ?? []).filter(
        (item) => item.isActive && item.organizationCompanyGuid === companyId,
      ),
    [policies.data, companyId],
  );

  const save = useMutation({
    mutationFn: () => {
      if (!companyId) throw new Error('Company is required');
      if (!policyId) throw new Error('Policy is required');
      if (!title.trim()) throw new Error('Title is required');
      if (questions.some((item) => !item.text.trim())) throw new Error('Every question needs text');
      const payload = {
        organizationCompanyGuid: companyId,
        policyGuid: policyId,
        title,
        instructions,
        passingPercent: pass,
        maxAttempts: attempts,
        shuffleQuestions: shuffleQ,
        shuffleOptions: shuffleO,
        showScore,
        showAnswers: false,
        isActive: active,
        questions,
      };
      return quiz
        ? candidateOnboardingApi.updateQuiz(quiz.id, payload)
        : candidateOnboardingApi.createQuiz(payload);
    },
    onSuccess: async () => {
      notify.success('Quiz saved');
      await queryClient.invalidateQueries({ queryKey: candidateOnboardingKeys.all });
      onSaved();
    },
    onError: (error) => notify.error(error, 'Could not save quiz'),
  });

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>
            Company <span className="text-destructive">*</span>
          </Label>
          <Select
            value={companyId || '__none'}
            onValueChange={(value) => {
              const next = value === '__none' ? '' : value;
              setCompanyId(next);
              setPolicyId('');
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select company" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none">Select…</SelectItem>
              {(lookups.data?.companies ?? []).map((company) => (
                <SelectItem key={company.id} value={company.id}>
                  {companyLabel(company)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>
            Policy <span className="text-destructive">*</span>
          </Label>
          <Select
            value={policyId || '__none'}
            onValueChange={(value) => setPolicyId(value === '__none' ? '' : value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select policy" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none">Select…</SelectItem>
              {companyPolicies.map((policy) => (
                <SelectItem key={policy.id} value={policy.id}>
                  {policy.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label>Title</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Pass %</Label>
          <Input type="number" min={0} max={100} value={pass} onChange={(e) => setPass(Number(e.target.value))} />
        </div>
        <div className="space-y-1.5">
          <Label>Max attempts</Label>
          <Input
            type="number"
            min={1}
            max={5}
            value={attempts}
            onChange={(e) => setAttempts(Math.min(5, Math.max(1, Number(e.target.value) || 1)))}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label>Instructions</Label>
          <Textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} rows={2} />
        </div>
      </div>
      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={shuffleQ} onCheckedChange={setShuffleQ} /> Shuffle questions
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={shuffleO} onCheckedChange={setShuffleO} /> Shuffle options
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={showScore} onCheckedChange={setShowScore} /> Show score
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={active} onCheckedChange={setActive} /> Active
        </label>
      </div>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">Questions</p>
          <Button type="button" size="sm" variant="outline" onClick={() => setQuestions((c) => [...c, blankQuestion()])}>
            <Plus className="size-4" />
            Add question
          </Button>
        </div>
        {questions.map((question, qIndex) => (
          <div key={question.id} className="space-y-2 rounded-lg border p-3">
            <div className="flex justify-between gap-2">
              <Label>Question {qIndex + 1}</Label>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() =>
                  setQuestions((c) => (c.length === 1 ? [blankQuestion()] : c.filter((_, i) => i !== qIndex)))
                }
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
            <Input
              value={question.text}
              onChange={(e) =>
                setQuestions((c) => c.map((item, i) => (i === qIndex ? { ...item, text: e.target.value } : item)))
              }
            />
            <p className="text-xs text-muted-foreground">Select the correct option</p>
            {question.options.map((option, oIndex) => (
              <div key={option.id} className="flex items-center gap-2">
                <input
                  type="radio"
                  name={`correct-${question.id}`}
                  checked={question.correctOptionId === option.id}
                  onChange={() =>
                    setQuestions((c) =>
                      c.map((item, i) => (i === qIndex ? { ...item, correctOptionId: option.id } : item)),
                    )
                  }
                />
                <Input
                  value={option.text}
                  onChange={(e) =>
                    setQuestions((c) =>
                      c.map((item, i) =>
                        i === qIndex
                          ? {
                              ...item,
                              options: item.options.map((opt, oi) =>
                                oi === oIndex ? { ...opt, text: e.target.value } : opt,
                              ),
                            }
                          : item,
                      ),
                    )
                  }
                />
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={question.options.length <= 2}
                  onClick={() =>
                    setQuestions((c) =>
                      c.map((item, i) =>
                        i === qIndex
                          ? { ...item, options: item.options.filter((_, oi) => oi !== oIndex) }
                          : item,
                      ),
                    )
                  }
                >
                  ×
                </Button>
              </div>
            ))}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                setQuestions((c) =>
                  c.map((item, i) =>
                    i === qIndex
                      ? {
                          ...item,
                          options: [
                            ...item.options,
                            { id: newId(), text: `Option ${item.options.length + 1}` },
                          ],
                        }
                      : item,
                  ),
                )
              }
            >
              Add option
            </Button>
          </div>
        ))}
      </div>
      <div className={embedded ? 'flex justify-end gap-2' : ''}>
        {embedded ? (
          <Button type="button" variant="outline" onClick={onSaved}>
            Cancel
          </Button>
        ) : null}
        <Button type="button" disabled={save.isPending} onClick={() => save.mutate()}>
          {save.isPending ? 'Saving…' : 'Save quiz'}
        </Button>
      </div>
    </div>
  );
}

export function TemplatesPage() {
  const queryClient = useQueryClient();
  const list = useQuery({
    queryKey: candidateOnboardingKeys.templates,
    queryFn: candidateOnboardingApi.templates,
  });
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<CandTemplate | null | 'new'>(null);
  const [pending, setPending] = useState<CandTemplate | null>(null);
  const rows = list.data ?? [];
  const needle = search.trim().toLowerCase();
  const visible = useMemo(
    () =>
      rows.filter((row) => {
        if (!needle) return true;
        return [
          row.name,
          companyLabel({
            name: row.organizationCompanyName,
            code: row.organizationCompanyCode,
          }),
        ]
          .join(' ')
          .toLowerCase()
          .includes(needle);
      }),
    [rows, needle],
  );

  const remove = useMutation({
    mutationFn: (id: string) => candidateOnboardingApi.deleteTemplate(id),
    onSuccess: async () => {
      notify.success('Template deleted');
      setPending(null);
      await queryClient.invalidateQueries({ queryKey: candidateOnboardingKeys.all });
    },
    onError: (error) => notify.error(error, 'Delete failed'),
  });

  const columns = useMemo(
    () => [
      templateColumn.accessor('name', {
        header: 'Template',
        meta: { label: 'Template' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <span className="font-medium">
            {original.name}
            {original.isDefault ? (
              <span className="text-muted-foreground"> · Default</span>
            ) : null}
          </span>
        ),
      }),
      templateColumn.accessor(
        (row) =>
          companyLabel({
            name: row.organizationCompanyName,
            code: row.organizationCompanyCode,
          }),
        {
          id: 'company',
          header: 'Company',
          meta: { label: 'Company' },
        },
      ),
      templateColumn.accessor((row) => row.policyGuids?.length ?? 0, {
        id: 'policies',
        header: 'Policies',
        meta: { label: 'Policies', cellClassName: 'tabular-nums' },
      }),
      templateColumn.accessor((row) => row.quizGuids?.length ?? 0, {
        id: 'quizzes',
        header: 'Quizzes',
        meta: { label: 'Quizzes', cellClassName: 'tabular-nums' },
      }),
      templateColumn.accessor('isActive', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge
            label={getValue() ? 'Active' : 'Inactive'}
            tone={getValue() ? 'success' : 'neutral'}
          />
        ),
      }),
      templateColumn.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        enableSorting: false,
        cell: ({ row: { original } }) => {
          const openEdit = () => setEditing(original);
          return (
            <TableRowIconActions
              onView={openEdit}
              onEdit={openEdit}
              onDelete={() => setPending(original)}
            />
          );
        },
      }),
    ],
    [],
  );

  return (
    <LifecycleOpsShell
      title="Onboarding templates"
      description="Packs sent with a candidate invitation (policies, quizzes, videos, documents)."
      actions={
        <Button type="button" onClick={() => setEditing('new')}>
          <Plus />
          Add template
        </Button>
      }
    >
      {list.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(list.error)}
        </p>
      ) : (
        <DataTable
          columns={columns}
          data={visible}
          isLoading={list.isLoading}
          getRowId={(row) => row.id}
          empty={
            <EmptyState
              title="No templates"
              description="Create a template before inviting candidates."
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput onSearch={setSearch} placeholder="Search name, code or email" />
              }
            />
          )}
        />
      )}
      {editing ? (
        <TemplateBuilderDialog
          template={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
      <Dialog open={Boolean(pending)} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete template?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">{pending?.name} will be removed.</p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPending(null)}>
              Cancel
            </Button>
            <DeleteIconButton
              disabled={remove.isPending}
              onClick={() => pending && remove.mutate(pending.id)}
            />
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </LifecycleOpsShell>
  );
}

export function AddTemplatePage() {
  const navigate = useNavigate();
  const close = () => navigate('/ops/onboard/templates');
  return (
    <LifecycleOpsShell
      title="Onboarding templates"
      description="Packs sent with a candidate invitation (policies, quizzes, videos, documents)."
    >
      <TemplateBuilderDialog template={null} onClose={close} />
    </LifecycleOpsShell>
  );
}

function TemplateBuilderDialog({
  template,
  onClose,
}: {
  template: CandTemplate | null;
  onClose: () => void;
}) {
  return (
    <CompactFormSheet
      open
      onOpenChange={(open) => !open && onClose()}
      title={template ? 'Edit template' : 'Add template'}
      description="Map company policies and quizzes, required documents, and orientation videos."
      width="2xl"
    >
      <TemplateBuilderForm template={template} onSaved={onClose} embedded />
    </CompactFormSheet>
  );
}

function TemplateBuilderForm({
  template,
  onSaved,
  embedded,
}: {
  template: CandTemplate | null;
  onSaved: () => void;
  embedded?: boolean;
}) {
  const queryClient = useQueryClient();
  const lookups = useQuery({
    queryKey: candidateOnboardingKeys.lookups,
    queryFn: candidateOnboardingApi.lookups,
  });
  const policies = useQuery({
    queryKey: candidateOnboardingKeys.policies,
    queryFn: candidateOnboardingApi.policies,
  });
  const quizzes = useQuery({
    queryKey: candidateOnboardingKeys.quizzes,
    queryFn: candidateOnboardingApi.quizzes,
  });
  const [name, setName] = useState(template?.name ?? '');
  const [description, setDescription] = useState(template?.description ?? '');
  const [isDefault, setIsDefault] = useState(template?.isDefault ?? false);
  const [active, setActive] = useState(template?.isActive ?? true);
  const [companyId, setCompanyId] = useState(template?.organizationCompanyGuid ?? '');
  const [docs, setDocs] = useState(template?.requiredDocumentTypes?.join(', ') || 'Resume, Government ID');
  const [pass, setPass] = useState(Number(template?.passingPercent ?? 70));
  const [attempts, setAttempts] = useState(template?.maxQuizAttempts ?? 3);
  const [videos, setVideos] = useState<CandTemplateVideo[]>([blankVideo()]);
  const [videosReady, setVideosReady] = useState(!template?.videoGuids?.length);

  useEffect(() => {
    if (!template?.videoGuids?.length) return;
    let cancelled = false;
    void (async () => {
      const loaded: CandTemplateVideo[] = [];
      for (const id of template.videoGuids) {
        try {
          const video = await candidateOnboardingApi.video(id);
          loaded.push({
            existingVideoGuid: video.id,
            youtubeUrl: video.youtubeUrl,
            title: video.title,
            requiredWatchPercent: video.requiredWatchPercent,
            displayOrder: video.displayOrder,
          });
        } catch {
          /* skip missing */
        }
      }
      if (cancelled) return;
      setVideos(loaded.length ? loaded : [blankVideo()]);
      setVideosReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [template]);

  const company = lookups.data?.companies.find((item) => item.id === companyId);
  const mappedPolicies = useMemo(
    () =>
      (policies.data ?? []).filter(
        (item) => item.isActive && item.organizationCompanyGuid === companyId,
      ),
    [policies.data, companyId],
  );
  const mappedQuizzes = useMemo(
    () =>
      (quizzes.data ?? []).filter(
        (item) =>
          item.isActive &&
          item.organizationCompanyGuid === companyId &&
          mappedPolicies.some((policy) => policy.id === item.policyGuid),
      ),
    [quizzes.data, companyId, mappedPolicies],
  );

  const save = useMutation({
    mutationFn: () => {
      if (!companyId) throw new Error('Company is required');
      if (!/^[A-Za-z0-9]+(?:[ '\- ][A-Za-z0-9]+)*$/.test(name.trim())) {
        throw new Error('Template name can only contain letters, numbers, spaces, hyphens, and apostrophes.');
      }
      if (!videos.length || videos.some((item) => !youtubeOk(item.youtubeUrl))) {
        throw new Error('Please enter a valid YouTube link.');
      }
      const quizGuids = mappedPolicies
        .map((policy) => mappedQuizzes.find((quiz) => quiz.policyGuid === policy.id)?.id)
        .filter(Boolean) as string[];
      const payload = {
        name: name.trim(),
        description,
        isDefault,
        isActive: active,
        organizationCompanyGuid: companyId,
        policyGuids: mappedPolicies.map((item) => item.id),
        quizGuid: quizGuids[0] ?? null,
        quizGuids,
        requiredDocumentTypes: docs
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
        steps: ['personal', 'documents', 'policies', 'quiz', 'video', 'review'],
        videos,
        passingPercent: pass,
        maxQuizAttempts: attempts,
        requiredVideoWatchPercent: Math.min(...videos.map((item) => item.requiredWatchPercent || 80)),
      };
      return template
        ? candidateOnboardingApi.updateTemplate(template.id, payload)
        : candidateOnboardingApi.createTemplate(payload);
    },
    onSuccess: async () => {
      notify.success('Template saved');
      await queryClient.invalidateQueries({ queryKey: candidateOnboardingKeys.all });
      onSaved();
    },
    onError: (error) => notify.error(error, 'Could not save template'),
  });

  return (
    <div className="space-y-4">
      {!videosReady ? <LoadingState variant="rows" rows={2} /> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label>Name</Label>
          <Input maxLength={200} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>
            Company <span className="text-destructive">*</span>
          </Label>
          <Select value={companyId || '__none'} onValueChange={(value) => setCompanyId(value === '__none' ? '' : value)}>
            <SelectTrigger>
              <SelectValue placeholder="Select company" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none">Select…</SelectItem>
              {(lookups.data?.companies ?? []).map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {companyLabel(item)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Location</Label>
          <p className="rounded-md border px-3 py-2 text-sm text-muted-foreground">
            {company?.locationDisplay || '—'}
          </p>
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label>Description</Label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
        </div>
      </div>
      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={isDefault} onCheckedChange={(v) => setIsDefault(Boolean(v))} /> Default
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={active} onCheckedChange={setActive} /> Active
        </label>
      </div>
      <div className="rounded-lg border p-3 text-sm">
        <p className="mb-2 font-medium">Company mapping</p>
        <p className="mb-2 text-muted-foreground">Company → Policies → Policy quizzes → Videos</p>
        {!companyId ? (
          <p className="text-muted-foreground">Select a company to auto-map its policies and quizzes.</p>
        ) : !mappedPolicies.length ? (
          <p className="text-muted-foreground">No active policies found for this company.</p>
        ) : (
          mappedPolicies.map((policy) => {
            const quiz = mappedQuizzes.find((item) => item.policyGuid === policy.id);
            return (
              <div key={policy.id} className="mb-2">
                <p className="font-medium">{policy.title}</p>
                <p className="text-muted-foreground">Quiz: {quiz?.title ?? '— No quiz linked —'}</p>
              </div>
            );
          })
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label>Required documents (comma-separated)</Label>
          <Input value={docs} onChange={(e) => setDocs(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Pass %</Label>
          <Input type="number" min={0} max={100} value={pass} onChange={(e) => setPass(Number(e.target.value))} />
        </div>
        <div className="space-y-1.5">
          <Label>Max quiz attempts</Label>
          <Input
            type="number"
            min={1}
            max={5}
            value={attempts}
            onChange={(e) => setAttempts(Math.min(5, Math.max(1, Number(e.target.value) || 1)))}
          />
        </div>
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">Orientation videos (YouTube)</p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              setVideos((c) => [...c, { ...blankVideo(), displayOrder: c.length + 1 }])
            }
          >
            Add video
          </Button>
        </div>
        {videos.map((video, index) => (
          <div key={index} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-12">
            <div className="space-y-1 sm:col-span-5">
              <Label>YouTube link</Label>
              <Input
                value={video.youtubeUrl}
                onChange={(e) =>
                  setVideos((c) => c.map((item, i) => (i === index ? { ...item, youtubeUrl: e.target.value } : item)))
                }
              />
            </div>
            <div className="space-y-1 sm:col-span-3">
              <Label>Title</Label>
              <Input
                value={video.title ?? ''}
                onChange={(e) =>
                  setVideos((c) => c.map((item, i) => (i === index ? { ...item, title: e.target.value } : item)))
                }
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Watch %</Label>
              <Input
                type="number"
                value={video.requiredWatchPercent}
                onChange={(e) =>
                  setVideos((c) =>
                    c.map((item, i) =>
                      i === index ? { ...item, requiredWatchPercent: Number(e.target.value) } : item,
                    ),
                  )
                }
              />
            </div>
            <div className="flex items-end sm:col-span-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() =>
                  setVideos((c) => (c.length === 1 ? [blankVideo()] : c.filter((_, i) => i !== index)))
                }
              >
                Remove
              </Button>
            </div>
          </div>
        ))}
      </div>
      <div className={embedded ? 'flex justify-end gap-2' : ''}>
        {embedded ? (
          <Button type="button" variant="outline" onClick={onSaved}>
            Cancel
          </Button>
        ) : null}
        <Button type="button" disabled={save.isPending || !videosReady} onClick={() => save.mutate()}>
          {save.isPending ? 'Saving…' : 'Save template'}
        </Button>
      </div>
    </div>
  );
}
