import type { CellContext, ColumnDef } from '@tanstack/react-table';
import { Download, Eye, Mail, Plus, Save, Send, Trash2 } from 'lucide-react';
import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { Link, useNavigate } from 'react-router';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { SendMailDialog, type SendKind } from '@/components/common/SendMailDialog';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { RoleScreen } from '@/roles/common/RoleScreen';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions, type RowAction } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { useRegisterFilter } from '@/components/tables/filterRegistry';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { notify } from '@/services/notification/toast.service';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { useUiStore, type TableView } from '@/stores/ui/ui.store';
import { cn } from '@/utils/cn';
import { printStatement } from '@/utils/export/exportPdf';

const TONES: Record<string, StatusTone> = {
  Yes: 'success',
  No: 'neutral',
  Active: 'success',
  Inactive: 'neutral',
  Pending: 'warning',
  Approved: 'success',
  Completed: 'success',
  'Invitation Sent': 'info',
  Open: 'warning',
  Present: 'success',
  Paid: 'success',
  Draft: 'neutral',
  Mandatory: 'primary',
  Optional: 'neutral',
  'In progress': 'warning',
  Overdue: 'danger',
  Cleared: 'success',
  Blocked: 'danger',
  Stored: 'info',
  Rejected: 'danger',
  Absent: 'danger',
  Late: 'warning',
  'On leave': 'info',
  Unmarked: 'neutral',
};

export interface AddonRow {
  id: string;
  [key: string]: string;
}

export interface AddonColumn {
  key: string;
  label: string;
  /** Custom content; otherwise the value, shown as a status badge when it is one. */
  cell?: (row: AddonRow) => ReactNode;
  /** What Sort by orders on, e.g. a timestamp for a date stored as text. */
  sortValue?: (row: AddonRow) => string | number;
  /** Only shown in this layout. Not sortable, so a sort survives switching layouts. */
  view?: TableView;
  /** In grid cards, put the value under its label (for wide content). */
  stacked?: boolean;
}

/** A Filter panel choice matched against `row[key]`. Label is plural, e.g. "Statuses". */
export interface AddonFilter {
  key: string;
  label: string;
  options: readonly { value: string; label: string }[];
}

export interface AddonField {
  name: string;
  label: string;
  options?: readonly string[];
  multiline?: boolean;
  placeholder?: string;
}

/** Page frame for an HR Admin / Super Admin add-on. Does not change the shared shell. */
export function AdminPage({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <RoleScreen title={title} description={description} actions={actions}>
      {children}
    </RoleScreen>
  );
}

/** Name cell with an avatar and a muted second line, e.g. department or role. */
export function AddonPerson({ name, detail }: { name: string; detail?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <PersonAvatar name={name} size="sm" />
      <div className="min-w-0">
        <p className="truncate font-medium">{name}</p>
        {detail && <p className="truncate text-xs text-muted-foreground">{detail}</p>}
      </div>
    </div>
  );
}

export function AddonCell({ value }: { value: string }) {
  const tone = TONES[value];
  if (!tone) return value;
  return <StatusBadge label={value} tone={tone} />;
}

function selectClassName() {
  return 'h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';
}

/** Date field for the shared filter row. Registers itself so Reset can clear it. */
export function DateFilter({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: string;
  onChange: (value: string | undefined) => void;
}) {
  useRegisterFilter(Boolean(value), () => onChange(undefined));
  return (
    <Input
      type="date"
      aria-label={label}
      value={value ?? ''}
      onChange={(event) => onChange(event.target.value || undefined)}
      className="w-full sm:w-auto"
    />
  );
}

/** Same list control the rest of the app uses: search, tucked filters, grid then table. */
export function AddonTable<TData>({
  data,
  columns,
  searchPlaceholder = 'Search',
  onSearch,
  searchKey = 0,
  filters,
  actions,
  getRowId,
  onRowClick,
}: {
  data: TData[];
  columns: ColumnDef<TData>[];
  searchPlaceholder?: string;
  onSearch: (value: string) => void;
  searchKey?: number;
  filters?: ReactNode;
  actions?: ReactNode;
  getRowId: (row: TData) => string;
  onRowClick?: (row: TData) => void;
}) {
  return (
    <DataTable
      columns={columns}
      data={data}
      getRowId={getRowId}
      onRowClick={onRowClick}
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={
            <SearchInput key={searchKey} onSearch={onSearch} placeholder={searchPlaceholder} />
          }
          filters={filters}
          actions={actions}
        />
      )}
    />
  );
}

function AddonFields({
  fields,
  draft,
  errors,
  onChange,
}: {
  fields: readonly AddonField[];
  draft: Record<string, string>;
  errors: Record<string, string>;
  onChange: (name: string, value: string) => void;
}) {
  return fields.map((field) => {
    const error = errors[field.name];
    return (
      <div key={field.name} className={cn('space-y-1.5', field.multiline && 'sm:col-span-2')}>
        <Label htmlFor={field.name}>{field.label}</Label>
        {field.options ? (
          <select
            id={field.name}
            className={selectClassName()}
            value={draft[field.name] ?? ''}
            aria-invalid={error ? true : undefined}
            onChange={(event) => onChange(field.name, event.target.value)}
          >
            <option value="">Select</option>
            {field.options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        ) : field.multiline ? (
          <Textarea
            id={field.name}
            value={draft[field.name] ?? ''}
            placeholder={field.placeholder}
            aria-invalid={error ? true : undefined}
            onChange={(event) => onChange(field.name, event.target.value)}
          />
        ) : (
          <Input
            id={field.name}
            value={draft[field.name] ?? ''}
            placeholder={field.placeholder}
            aria-invalid={error ? true : undefined}
            onChange={(event) => onChange(field.name, event.target.value)}
          />
        )}
        {error && (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
      </div>
    );
  });
}

/** Full-page editor with a live preview. Cancel returns to the list. */
export function AddonFormPage({
  title,
  description,
  backTo,
  fields,
  onSave,
  preview,
}: {
  title: string;
  description: string;
  backTo: string;
  fields: readonly AddonField[];
  onSave: (draft: Record<string, string>) => void;
  preview: (draft: Readonly<Record<string, string>>) => ReactNode;
}) {
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [previewing, setPreviewing] = useState(false);
  const [sending, setSending] = useState<SendKind | null>(null);
  const subject = documentName(title, draft);

  const invalid = () => {
    const next: Record<string, string> = {};
    for (const field of fields) {
      if (!(draft[field.name] ?? '').trim()) next[field.name] = `${field.label} is required`;
    }
    setErrors(next);
    const missing = fields.find((field) => next[field.name]);
    if (!missing) return false;
    notify.warning(`Enter ${missing.label}`);
    document.getElementById(missing.name)?.focus();
    return true;
  };

  const print = () =>
    printStatement({
      filename: `${slug(subject)}.pdf`,
      title: subject,
      subtitle: documentKind(title),
      rows: fields
        .filter((field) => !field.multiline)
        .map((field) => ({ label: field.label, value: draft[field.name] ?? '' })),
      paragraphs: fields.filter((field) => field.multiline).map((field) => draft[field.name] ?? ''),
    });

  const download = () => {
    if (invalid()) return;
    print();
    notify.success(`${subject} is ready to print`);
  };

  const openSend = (kind: SendKind) => {
    if (!invalid()) setSending(kind);
  };

  const sent = (kind: SendKind) => {
    if (kind === 'pdf') print();
    notify.success(kind === 'pdf' ? `${subject} is ready to send` : `${subject} email is ready`);
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (invalid()) return;
    onSave(draft);
    notify.success('Saved');
    navigate(backTo);
  };

  return (
    <AdminPage title={title} description={description}>
      <form onSubmit={save} className="flex flex-col gap-4">
        <div className="grid items-stretch gap-4 lg:grid-cols-2">
          <section className="min-w-0 rounded-xl border bg-card shadow-xs">
            <h2 className="border-b px-4 py-3 text-sm font-semibold">Edit details</h2>
            <div className="grid gap-4 p-4 sm:grid-cols-2">
              <AddonFields
                fields={fields}
                draft={draft}
                errors={errors}
                onChange={(name, value) => {
                  setDraft((current) => ({ ...current, [name]: value }));
                  setErrors((current) => {
                    if (!current[name]) return current;
                    return Object.fromEntries(
                      Object.entries(current).filter(([entry]) => entry !== name),
                    );
                  });
                }}
              />
            </div>
          </section>
          <section className="flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card shadow-xs">
            <h2 className="shrink-0 border-b px-4 py-3 text-sm font-semibold">Live preview</h2>
            <div className="relative min-h-[32rem] flex-1">
              <div className="absolute inset-0 overflow-y-auto bg-muted/40 p-4">
                {preview(draft)}
              </div>
            </div>
          </section>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-3">
          <Button type="button" variant="outline" onClick={() => navigate(backTo)}>
            Cancel
          </Button>
          <Button type="button" variant="outline" onClick={() => setPreviewing(true)}>
            <Eye aria-hidden />
            Preview
          </Button>
          <Button type="button" variant="outline" onClick={download}>
            <Download aria-hidden />
            Download PDF
          </Button>
          <Button type="button" variant="outline" onClick={() => openSend('pdf')}>
            <Send aria-hidden />
            Send PDF
          </Button>
          <Button type="button" variant="outline" onClick={() => openSend('email')}>
            <Mail aria-hidden />
            Send Email
          </Button>
          <Button type="submit">
            <Save aria-hidden />
            Save
          </Button>
        </div>
      </form>

      <Dialog open={previewing} onOpenChange={setPreviewing}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{subject}</DialogTitle>
            <DialogDescription>{documentKind(title)} preview</DialogDescription>
          </DialogHeader>
          <div className="max-h-[70vh] overflow-y-auto rounded-lg bg-muted/40 p-4">
            {preview(draft)}
          </div>
        </DialogContent>
      </Dialog>

      <SendMailDialog
        kind={sending}
        initial={{
          to: draft.email?.trim() ?? '',
          cc: '',
          bcc: '',
          subject,
          message: fields
            .map((field) => `${field.label}: ${draft[field.name]?.trim() || '—'}`)
            .join('\n'),
        }}
        onClose={() => setSending(null)}
        onSend={sent}
      />
    </AdminPage>
  );
}

/** "Add Policy Pack" → "Policy Pack". */
function documentKind(title: string) {
  return title.replace(/^(add|new)\s+/i, '');
}

/** The record's own name when typed, otherwise the kind of document. */
function documentName(title: string, draft: Readonly<Record<string, string>>) {
  const named = [draft.title, draft.name, draft.candidate].find((value) => value?.trim());
  return named?.trim() ?? documentKind(title);
}

function slug(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

interface CrudCellState {
  columns: readonly AddonColumn[];
  rowAction?: (row: AddonRow) => ReactNode;
  rowMenu?: (row: AddonRow) => RowAction[];
  remove: (row: AddonRow) => void;
}

const CrudCellContext = createContext<CrudCellState>({ columns: [], remove: () => undefined });

// Cells are module-level components reading context: an inline cell function would be a new
// component type on every render and remount, losing focus and any state inside the cell.
function CrudCell({ row, column }: CellContext<AddonRow, unknown>) {
  const { columns } = useContext(CrudCellContext);
  const config = columns.find((item) => item.key === column.id);
  if (config?.cell) return config.cell(row.original);
  return <AddonCell value={row.original[column.id] ?? ''} />;
}

function CrudActionsCell({ row }: CellContext<AddonRow, unknown>) {
  const { columns, rowAction, rowMenu, remove } = useContext(CrudCellContext);
  const item = row.original;
  // Buttons here must not also trigger the row's own click.
  const stop = (event: { stopPropagation: () => void }) => event.stopPropagation();
  if (rowMenu) {
    const first = columns[0];
    return (
      <div className="flex justify-end gap-2 whitespace-nowrap" onClick={stop}>
        {rowAction?.(item)}
        <DataTableRowActions
          label={(first && item[first.key]) || 'this row'}
          actions={[
            ...rowMenu(item),
            { label: 'Delete', icon: Trash2, destructive: true, onSelect: () => remove(item) },
          ]}
        />
      </div>
    );
  }
  return (
    <div className="flex justify-end gap-2 whitespace-nowrap" onClick={stop}>
      {rowAction?.(item)}
      <Button variant="outline" size="sm" onClick={() => remove(item)}>
        Remove
      </Button>
    </div>
  );
}

/** Table plus an add action. Rows stay in local state unless the list is shared with a form page. */
export function CrudPage({
  title,
  description,
  addLabel,
  columns,
  initial = [],
  fields,
  rowAction,
  rowMenu,
  rows: externalRows,
  onRowsChange,
  addHref,
  onAdd,
  filterBy,
  searchKeys = [],
  searchPlaceholder,
  initialView,
  embedded = false,
  onRowClick,
  summary,
}: {
  title: string;
  description: string;
  addLabel: string;
  columns: readonly AddonColumn[];
  initial?: readonly AddonRow[];
  fields: readonly AddonField[];
  rowAction?: (row: AddonRow) => ReactNode;
  /** Row actions in a three-dot menu; Remove is added last. Replaces the Remove button. */
  rowMenu?: (row: AddonRow) => RowAction[];
  /** When set, the list is owned outside this page (so a create page can add a row). */
  rows?: readonly AddonRow[];
  onRowsChange?: (rows: AddonRow[]) => void;
  /** Opens a page instead of a dialog. */
  addHref?: string;
  /** Opens the page's own editor instead of the built-in add dialog. */
  onAdd?: () => void;
  /** Filter panel choices; by default, every option field that is also a column. */
  filterBy?: readonly AddonFilter[];
  /** Row keys the search also matches besides the columns. */
  searchKeys?: readonly string[];
  searchPlaceholder?: string;
  /** Layout the list opens in on every visit; the user can still switch. */
  initialView?: TableView;
  /** Renders only the list, for a section inside another page; the add action joins the toolbar. */
  embedded?: boolean;
  /** Opens the row, e.g. a details panel. Clicks on the row's buttons are not passed on. */
  onRowClick?: (row: AddonRow) => void;
  /** Content above the list, e.g. KPI cards, built from the current rows. */
  summary?: (rows: readonly AddonRow[]) => ReactNode;
}) {
  const view = useUiStore((state) => state.tableView);
  useLayoutEffect(() => {
    if (initialView) useUiStore.getState().setTableView(initialView);
  }, [initialView]);

  const [internalRows, setInternalRows] = useState<AddonRow[]>(initial.map((row) => ({ ...row })));
  const rows = externalRows ? externalRows.map((row) => ({ ...row })) : internalRows;
  const updateRows = (next: AddonRow[]) => {
    if (onRowsChange) onRowsChange(next);
    else setInternalRows(next);
  };
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [selected, setSelected] = useState<Record<string, string | undefined>>({});

  const filterable: readonly AddonFilter[] =
    filterBy ??
    fields
      .filter((field) => field.options && columns.some((column) => column.key === field.name))
      .map((field) => ({
        key: field.name,
        label: field.label,
        options: (field.options ?? []).map((option) => ({ value: option, label: option })),
      }));

  const searched = [...columns.map((column) => column.key), ...searchKeys];
  const visible = rows.filter((row) => {
    const haystack = searched
      .map((key) => row[key] ?? '')
      .join(' ')
      .toLowerCase();
    if (query.trim() && !haystack.includes(query.trim().toLowerCase())) return false;
    return filterable.every((filter) => {
      const chosen = selected[filter.key];
      return !chosen || row[filter.key] === chosen;
    });
  });

  const activeCount = filterable.filter((filter) => selected[filter.key]).length;

  const remove = (item: AddonRow) => {
    updateRows(rows.filter((row) => row.id !== item.id));
    notify.success('Removed');
  };

  const tableColumns: ColumnDef<AddonRow>[] = [
    ...columns
      .filter((column) => !column.view || column.view === view)
      .map((column): ColumnDef<AddonRow> => ({
        id: column.key,
        accessorFn: column.sortValue ?? ((row: AddonRow) => row[column.key] ?? ''),
        header: column.label,
        enableSorting: !column.view,
        meta: { label: column.label, ...(column.stacked && { gridStacked: true }) },
        cell: CrudCell,
      })),
    {
      id: ACTIONS_COLUMN_ID,
      header: '',
      enableSorting: false,
      meta: { label: 'Actions' },
      cell: CrudActionsCell,
    },
  ];

  const save = (event: FormEvent) => {
    event.preventDefault();
    const missing = fields.find((field) => !(draft[field.name] ?? '').trim());
    if (missing) {
      notify.warning(`Enter ${missing.label}`);
      return;
    }
    const row: AddonRow = { id: `row-${Date.now()}` };
    for (const column of columns) row[column.key] = draft[column.key] ?? '—';
    for (const field of fields) row[field.name] = draft[field.name] ?? '';
    updateRows([row, ...rows]);
    setDraft({});
    setOpen(false);
    notify.success('Saved');
  };

  const addAction = addHref ? (
    <Button asChild>
      <Link to={addHref}>
        <Plus />
        {addLabel}
      </Link>
    </Button>
  ) : (
    <Button onClick={() => (onAdd ? onAdd() : setOpen(true))}>
      <Plus />
      {addLabel}
    </Button>
  );

  const body = (
    <>
      <CrudCellContext.Provider value={{ columns, rowAction, rowMenu, remove }}>
        <AddonTable
          data={visible}
          columns={tableColumns}
          searchPlaceholder={searchPlaceholder}
          onSearch={setQuery}
          searchKey={searchKey}
          actions={embedded ? addAction : undefined}
          getRowId={(row) => row.id}
          onRowClick={onRowClick}
          filters={
            filterable.length > 0 ? (
              <FilterPanel
                activeCount={activeCount}
                onReset={() => {
                  setSelected({});
                  setQuery('');
                  setSearchKey((key) => key + 1);
                }}
              >
                {filterable.map((filter) => (
                  <FilterSelect
                    key={filter.key}
                    label={filter.label}
                    value={selected[filter.key]}
                    options={filter.options}
                    onChange={(value) =>
                      setSelected((current) => ({ ...current, [filter.key]: value }))
                    }
                  />
                ))}
              </FilterPanel>
            ) : undefined
          }
        />
      </CrudCellContext.Provider>

      {!addHref && !onAdd && (
        <CompactFormSheet
          open={open}
          onOpenChange={setOpen}
          title={addLabel}
          description={description}
          width="lg"
          footer={
            <>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" form="addon-crud-form">
                Save
              </Button>
            </>
          }
        >
            <form id="addon-crud-form" className="grid gap-3 sm:grid-cols-2" onSubmit={save}>
              <AddonFields
                fields={fields}
                draft={draft}
                errors={{}}
                onChange={(name, value) => setDraft((current) => ({ ...current, [name]: value }))}
              />
            </form>
        </CompactFormSheet>
      )}
    </>
  );

  if (embedded) return body;
  return (
    <AdminPage title={title} description={description} actions={addAction}>
      {summary?.(rows)}
      {body}
    </AdminPage>
  );
}
