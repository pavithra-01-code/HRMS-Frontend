import { CalendarClock, EyeOff, IndianRupee, Lock, Save, Undo2 } from 'lucide-react';
import { useState } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { UnsavedChangesDialog } from '@/components/dialogs/UnsavedChangesDialog';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ROLES } from '@/constants/role.constants';
import { usePermission } from '@/hooks/auth/usePermission';
import { useUnsavedChangesGuard } from '@/hooks/forms/useUnsavedChangesGuard';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';

import { AccessLegendCard } from '../components/fieldSecurity/AccessLegendCard';
import { FieldAccessMatrix } from '../components/fieldSecurity/FieldAccessMatrix';
import { MaskingPreviewCard } from '../components/fieldSecurity/MaskingPreviewCard';
import { ACCESS_CONTROL_ROUTES } from '../constants/accessControl.constants';
import {
  FIELD_ACCESS_META,
  FIELD_ENTITIES,
  FIELD_ENTITY_LABELS,
  SALARY_FIELD_KEY,
  type FieldAccess,
  type FieldEntity,
} from '../constants/fieldSecurity.constants';
import { useFieldSecurity, useSaveFieldRules } from '../hooks/useFieldSecurity';
import type { FieldAccessEdits } from '../types/fieldSecurity.types';
import { accessFor, canSeeInFull, changedCells, changedRules } from '../utils/fieldMasking';

const CHANGE_PREVIEW = 6;
const NAMED_ROLES = 3;

/** SA-6: who sees which sensitive field in full, masked, or not at all. */
export default function FieldSecurityPage() {
  const title = useNavItemLabel(ACCESS_CONTROL_ROUTES.fieldSecurity, 'Field-level Security');
  usePageTitle(title);

  const format = useFormatters();
  const { can } = usePermission();
  const editable = can(PERMISSIONS.ACCESS.MANAGE_FIELD_SECURITY);
  const query = useFieldSecurity();
  const save = useSaveFieldRules();
  const [entity, setEntity] = useState<FieldEntity>('EMPLOYEE');
  const [edits, setEdits] = useState<FieldAccessEdits>({});
  const [previewRoleId, setPreviewRoleId] = useState<string>(ROLES.MANAGER);
  const [confirming, setConfirming] = useState(false);

  const fields = query.data?.fields ?? [];
  const roles = query.data?.roles ?? [];
  const lastChange = query.data?.lastChange ?? null;

  const changes = changedCells(fields, edits);
  const dirty = changes.length > 0;
  const blocker = useUnsavedChangesGuard(dirty);
  const unsavedByEntity = new Set(changes.map((change) => change.field.entity));

  const spii = fields.filter((field) => field.sensitivity === 'SPII').length;
  const financial = fields.filter((field) => field.sensitivity === 'FINANCIAL').length;
  const forManagers = fields.map((field) => accessFor(field, ROLES.MANAGER));
  const maskedForManagers = forManagers.filter((access) => access === 'MASKED').length;
  const hiddenForManagers = forManagers.filter((access) => access === 'HIDDEN').length;
  const salaryField = fields.find((field) => field.key === SALARY_FIELD_KEY);
  const salaryRoles = salaryField
    ? roles.filter((role) => canSeeInFull(accessFor(salaryField, role.id)))
    : [];
  const roleName = (roleId: string) => roles.find((role) => role.id === roleId)?.name ?? roleId;

  const setCell = (fieldKey: string, roleId: string, access: FieldAccess) =>
    setEdits((current) => ({ ...current, [fieldKey]: { ...current[fieldKey], [roleId]: access } }));

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Control who sees salaries, government IDs, bank and health data, field by field and role by role."
        actions={
          editable && (
            <>
              {dirty && (
                <Button variant="ghost" onClick={() => setEdits({})} disabled={save.isPending}>
                  <Undo2 aria-hidden />
                  Discard
                </Button>
              )}
              <Button onClick={() => setConfirming(true)} disabled={!dirty || save.isPending}>
                <Save aria-hidden />
                {dirty
                  ? `Save ${changes.length} ${changes.length === 1 ? 'change' : 'changes'}`
                  : 'Save changes'}
              </Button>
            </>
          )
        }
      />

      <StatGrid>
        <KpiCard
          label="Protected fields"
          value={String(fields.length)}
          icon={Lock}
          tone="primary"
          footnote={`${spii} sensitive PII · ${financial} financial`}
        />
        <KpiCard
          label="Masked for managers"
          value={String(maskedForManagers)}
          icon={EyeOff}
          tone="warning"
          footnote={`${hiddenForManagers} more hidden completely`}
        />
        <KpiCard
          label="Roles with salary access"
          value={String(salaryRoles.length)}
          suffix={`of ${roles.length}`}
          icon={IndianRupee}
          tone="violet"
          footnote={
            salaryRoles.length
              ? `${salaryRoles
                  .slice(0, NAMED_ROLES)
                  .map((role) => role.name)
                  .join(
                    ', ',
                  )}${salaryRoles.length > NAMED_ROLES ? ` +${salaryRoles.length - NAMED_ROLES}` : ''}`
              : 'Nobody sees salaries in full'
          }
        />
        <KpiCard
          label="Last change"
          value={lastChange ? format.pattern(lastChange.at, 'd MMM') : '—'}
          icon={CalendarClock}
          tone="info"
          footnote={lastChange ? `${lastChange.by}: ${lastChange.summary}` : 'No changes yet'}
        />
      </StatGrid>

      <QueryState query={query} loading={<LoadingState rows={6} />}>
        {(loaded) => (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <Tabs value={entity} onValueChange={(value) => setEntity(value as FieldEntity)}>
                <TabsList>
                  {FIELD_ENTITIES.map((item) => (
                    <TabsTrigger key={item} value={item}>
                      {FIELD_ENTITY_LABELS[item]}
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {loaded.fields.filter((field) => field.entity === item).length}
                      </span>
                      {unsavedByEntity.has(item) && (
                        <>
                          <span className="size-1.5 rounded-full bg-destructive" aria-hidden />
                          <span className="sr-only">(unsaved changes)</span>
                        </>
                      )}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>
            <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
              <div className="min-w-0">
                <FieldAccessMatrix
                  title={`${FIELD_ENTITY_LABELS[entity]} fields`}
                  fields={loaded.fields.filter((field) => field.entity === entity)}
                  roles={loaded.roles}
                  edits={edits}
                  editable={editable}
                  onChange={setCell}
                />
              </div>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-1">
                <MaskingPreviewCard
                  fields={loaded.fields.filter((field) => field.entity === entity)}
                  roles={loaded.roles}
                  edits={edits}
                  roleId={previewRoleId}
                  onRoleChange={setPreviewRoleId}
                />
                <AccessLegendCard />
              </div>
            </div>
          </div>
        )}
      </QueryState>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Save ${changes.length} access ${changes.length === 1 ? 'change' : 'changes'}?`}
        description={
          <span className="block space-y-2">
            <span className="block">
              They apply immediately on every screen, export and API response. The change is
              recorded in the audit trail.
            </span>
            <span className="block space-y-0.5">
              {changes.slice(0, CHANGE_PREVIEW).map(({ field, roleId, access }) => (
                <span key={`${field.key}-${roleId}`} className="block text-xs">
                  {roleName(roleId)} · {field.label}:{' '}
                  {FIELD_ACCESS_META[accessFor(field, roleId)].label} →{' '}
                  <span className="font-semibold">{FIELD_ACCESS_META[access].label}</span>
                </span>
              ))}
              {changes.length > CHANGE_PREVIEW && (
                <span className="block text-xs">and {changes.length - CHANGE_PREVIEW} more</span>
              )}
            </span>
          </span>
        }
        confirmLabel="Save changes"
        onConfirm={async () => {
          await save.mutateAsync({ rules: changedRules(fields, edits) });
          setEdits({});
        }}
      />
      <UnsavedChangesDialog blocker={blocker} />
    </PageTransition>
  );
}
