import { ArrowLeft, CheckCircle2, Download, FileSpreadsheet, Loader2, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';

import { PageHeader } from '@/components/common/PageHeader';
import { Stepper } from '@/components/common/Stepper';
import { FileUpload } from '@/components/forms/FileUpload';
import { PageTransition } from '@/components/motion/PageTransition';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { parseCsv } from '@/utils/csv/parseCsv';
import { downloadBlob } from '@/utils/export/downloadBlob';

import { ImportHistoryCard } from '../components/lifecycle/ImportHistoryCard';
import { ImportMappingStep } from '../components/lifecycle/ImportMappingStep';
import { ImportReviewStep } from '../components/lifecycle/ImportReviewStep';
import { EMPLOYEE_ROUTES } from '../constants/employee.constants';
import {
  IMPORT_FIELDS,
  IMPORT_TEMPLATE_FILENAME,
  LIFECYCLE_ROUTES,
} from '../constants/lifecycle.constants';
import { useDepartmentOptions } from '../hooks/useDepartmentOptions';
import { useImportEmployees } from '../hooks/useLifecycle';
import type { ImportRecord } from '../types/lifecycle.types';
import {
  autoMapColumns,
  importTemplateCsv,
  validateImportRows,
  type ColumnMapping,
} from '../utils/importEmployees';

const STEPS = [
  { key: 'upload', label: 'Upload', description: 'CSV file' },
  { key: 'map', label: 'Map columns', description: 'Match headers' },
  { key: 'review', label: 'Review', description: 'Check rows' },
  { key: 'done', label: 'Done', description: 'Employees added' },
] as const;
const STEP = { UPLOAD: 0, MAP: 1, REVIEW: 2, DONE: 3 } as const;

interface ParsedFile {
  name: string;
  headers: string[];
  rows: string[][];
}

function downloadTemplate() {
  downloadBlob(
    new Blob(['\uFEFF', importTemplateCsv()], { type: 'text/csv;charset=utf-8' }),
    IMPORT_TEMPLATE_FILENAME,
  );
}

/** HR-4: upload a CSV, map its columns, validate every row and create the employees. */
export default function BulkImportPage() {
  const title = useNavItemLabel(LIFECYCLE_ROUTES.import, 'Bulk Import');
  usePageTitle(title);

  const departments = useDepartmentOptions();
  const importEmployees = useImportEmployees();
  const [step, setStep] = useState<number>(STEP.UPLOAD);
  const [file, setFile] = useState<ParsedFile | null>(null);
  const [fileError, setFileError] = useState<string>();
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [result, setResult] = useState<ImportRecord | null>(null);

  const reviewed = file ? validateImportRows(file.rows, mapping, departments.data ?? []) : [];
  const ready = reviewed.flatMap((row) => row.employee ?? []);
  const missingRequired = IMPORT_FIELDS.filter(
    (field) => field.required && mapping[field.key] === undefined,
  );

  async function handleFile([selected]: File[]) {
    if (!selected) return;
    const [headers = [], ...rows] = parseCsv(await selected.text());
    if (rows.length === 0) {
      setFileError(`${selected.name} has no employee rows below the header.`);
      return;
    }
    setFileError(undefined);
    setFile({ name: selected.name, headers, rows });
    setMapping(autoMapColumns(headers));
    setStep(STEP.MAP);
  }

  function reset() {
    setFile(null);
    setMapping({});
    setResult(null);
    setStep(STEP.UPLOAD);
  }

  async function runImport() {
    if (!file) return;
    const record = await importEmployees.mutateAsync({
      fileName: file.name,
      rows: ready,
      skipped: reviewed.length - ready.length,
    });
    setResult(record);
    setStep(STEP.DONE);
  }

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Add many employees at once from a spreadsheet."
        actions={
          <Button variant="outline" onClick={downloadTemplate}>
            <Download aria-hidden />
            Download template
          </Button>
        }
      />

      <div className="grid gap-5 xl:grid-cols-3">
        <Card className="min-w-0 self-start xl:col-span-2">
          <CardHeader className="border-b">
            <Stepper steps={STEPS} current={step} />
          </CardHeader>
          <CardContent className="space-y-5">
            {file && step !== STEP.DONE && (
              <div className="flex items-center gap-3 rounded-lg border bg-muted/40 px-3 py-2.5">
                <FileSpreadsheet className="size-5 shrink-0 text-success" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {file.rows.length} rows · {file.headers.length} columns
                  </p>
                </div>
                <Button variant="ghost" size="icon" onClick={reset} aria-label="Remove file">
                  <X aria-hidden />
                </Button>
              </div>
            )}

            {step === STEP.UPLOAD && (
              <div className="space-y-4">
                <FileUpload accept=".csv,text/csv" onFilesSelected={handleFile} />
                {fileError && (
                  <p role="alert" className="text-sm text-destructive">
                    {fileError}
                  </p>
                )}
                <div className="space-y-2">
                  <p className="text-sm font-medium">Columns we read</p>
                  <div className="flex flex-wrap gap-1.5">
                    {IMPORT_FIELDS.map((field) => (
                      <Badge key={field.key} variant={field.required ? 'secondary' : 'outline'}>
                        {field.label}
                        {!field.required && ' (optional)'}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === STEP.MAP && file && (
              <>
                <ImportMappingStep
                  headers={file.headers}
                  sample={file.rows[0] ?? []}
                  mapping={mapping}
                  onChange={setMapping}
                />
                <StepActions
                  onBack={reset}
                  backLabel="Choose another file"
                  hint={
                    missingRequired.length > 0 &&
                    `Map ${missingRequired.map((field) => field.label.toLowerCase()).join(', ')} to continue.`
                  }
                >
                  <Button
                    disabled={missingRequired.length > 0}
                    onClick={() => setStep(STEP.REVIEW)}
                  >
                    Continue
                  </Button>
                </StepActions>
              </>
            )}

            {step === STEP.REVIEW && (
              <>
                <ImportReviewStep rows={reviewed} />
                <StepActions
                  onBack={() => setStep(STEP.MAP)}
                  backLabel="Back to mapping"
                  hint={
                    ready.length === 0 && 'Every row has errors. Fix the file and upload again.'
                  }
                >
                  <Button
                    disabled={ready.length === 0 || importEmployees.isPending}
                    onClick={() => void runImport().catch(() => undefined)}
                  >
                    {importEmployees.isPending && <Loader2 className="animate-spin" aria-hidden />}
                    Import {ready.length} employee{ready.length === 1 ? '' : 's'}
                  </Button>
                </StepActions>
              </>
            )}

            {step === STEP.DONE && result && (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <span className="flex size-14 items-center justify-center rounded-full bg-success/10 text-success">
                  <CheckCircle2 className="size-7" aria-hidden />
                </span>
                <div className="space-y-1">
                  <p className="text-lg font-semibold">
                    {result.imported} employee{result.imported === 1 ? '' : 's'} imported
                  </p>
                  <p className="text-sm text-muted-foreground">
                    They start on probation and receive their welcome email today.
                    {result.skipped > 0 &&
                      ` ${result.skipped} ${result.skipped === 1 ? 'row was' : 'rows were'} skipped.`}
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  <Button variant="outline" onClick={reset}>
                    Import another file
                  </Button>
                  <Button asChild>
                    <Link to={EMPLOYEE_ROUTES.list}>View directory</Link>
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid content-start gap-5 md:grid-cols-2 xl:grid-cols-1">
          <ImportHistoryCard />
          <Card>
            <CardHeader>
              <CardTitle>Before you upload</CardTitle>
              <CardDescription>A few things that keep imports clean.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="list-disc space-y-2 pl-4 text-sm text-muted-foreground marker:text-primary">
                <li>Department names must match the ones in your organisation.</li>
                <li>Dates can be YYYY-MM-DD or DD/MM/YYYY.</li>
                <li>Work emails must be unique, in the file and in the directory.</li>
                <li>Imported employees start on probation.</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageTransition>
  );
}

interface StepActionsProps {
  onBack: () => void;
  backLabel: string;
  hint?: string | false;
  children: ReactNode;
}

function StepActions({ onBack, backLabel, hint, children }: StepActionsProps) {
  return (
    <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
      <Button variant="ghost" onClick={onBack} className="self-start">
        <ArrowLeft aria-hidden />
        {backLabel}
      </Button>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        {children}
      </div>
    </div>
  );
}
