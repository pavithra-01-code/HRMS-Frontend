import { ChevronLeft, ChevronRight, Download, Eye, Mail, Minus, Plus, Send } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import { PageHeader } from '@/components/common/PageHeader';
import { SendMailDialog, type MailDraft, type SendKind } from '@/components/common/SendMailDialog';
import { StatusBadge } from '@/components/common/StatusBadge';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { notify } from '@/services/notification/toast.service';
import { useClientConfig } from '@/stores/client/client.store';
import { cn } from '@/utils/cn';
import { toISODate } from '@/utils/date/parseDate';
import { documentHtml, printDocument } from '@/utils/export/exportPdf';

import { DOCUMENT_ROUTES } from '../constants/documents.constants';
import {
  letterDocumentHtml,
  letterHtml,
  letterPlainText,
  letterValues,
  validateLetter,
  type LetterTemplate,
} from '../letters/letterTemplates';

const PAGE_WIDTH = 794;
const PAGE_HEIGHT = 1123;

type ZoomMode = 'manual' | 'width' | 'page';

const emptyMail = (): MailDraft => ({ to: '', cc: '', bcc: '', subject: '', message: '' });

function initialValues(template: LetterTemplate) {
  const today = toISODate(new Date());
  return Object.fromEntries(
    template.fields.map((field) => [field.key, field.key === 'letterDate' ? today : '']),
  );
}

/** Two-panel editor: details on the left, the loaded letter on the right. */
export function TemplateEditor({ template }: { template: LetterTemplate }) {
  const navigate = useNavigate();
  const format = useFormatters();
  const companyName = useClientConfig().branding.companyName;
  const viewportRef = useRef<HTMLDivElement>(null);
  const [values, setValues] = useState(() => initialValues(template));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [page, setPage] = useState(0);
  const [zoomMode, setZoomMode] = useState<ZoomMode>('width');
  const [manualZoom, setManualZoom] = useState(1);
  const [fitScale, setFitScale] = useState(1);
  const [dispatch, setDispatch] = useState<SendKind | null>(null);
  const [mail, setMail] = useState<MailDraft>(emptyMail);

  const resolved = useMemo(
    () => letterValues(template, values, companyName, (value) => format.date(value)),
    [companyName, format, template, values],
  );
  const pages = useMemo(() => letterHtml(template, resolved), [resolved, template]);
  const pageCount = pages.length;
  const currentPage = Math.min(page, pageCount - 1);
  const scale = zoomMode === 'manual' ? manualZoom : fitScale;
  const previewHtml = documentHtml(`${template.name}.pdf`, pages[currentPage] ?? '', 'portrait');

  useLayoutEffect(() => {
    const node = viewportRef.current;
    if (!node || zoomMode === 'manual') return;
    const measure = () => {
      const width = Math.max(node.clientWidth - 32, 1);
      const height = Math.max(node.clientHeight - 32, 1);
      const next =
        zoomMode === 'width'
          ? width / PAGE_WIDTH
          : Math.min(width / PAGE_WIDTH, height / PAGE_HEIGHT);
      setFitScale(Math.max(0.35, Math.min(next, 1.5)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [zoomMode, currentPage]);

  const setField = (key: string, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      return Object.fromEntries(Object.entries(current).filter(([entry]) => entry !== key));
    });
  };

  const invalid = () => {
    const next = validateLetter(template, values);
    setErrors(next);
    const first = template.fields.find((field) => next[field.key]);
    if (first) document.getElementById(`letter-${first.key}`)?.focus();
    return Object.keys(next).length > 0;
  };

  const download = () => {
    if (invalid()) return;
    printDocument(`${template.id}.pdf`, letterDocumentHtml(pages), 'portrait');
    notify.success(`${template.name} is ready to print`);
  };

  const openDispatch = (kind: SendKind) => {
    if (invalid()) return;
    const who = values.employeeName?.trim() ?? '';
    setMail({
      to: values.workEmail?.trim() ?? '',
      cc: '',
      bcc: '',
      subject: who.length > 0 ? `${template.name} - ${who}` : template.name,
      message:
        kind === 'email'
          ? letterPlainText(pages)
          : `Please find the ${template.name}${who.length > 0 ? ` for ${who}` : ''} attached.`,
    });
    setDispatch(kind);
  };

  const sent = (kind: SendKind) => {
    if (kind === 'pdf') printDocument(`${template.id}.pdf`, letterDocumentHtml(pages), 'portrait');
    notify.success(
      kind === 'pdf' ? `${template.name} is ready to send` : `${template.name} email is ready`,
    );
  };

  const zoomBy = (direction: -1 | 1) => {
    const base = zoomMode === 'manual' ? manualZoom : fitScale;
    setManualZoom(Math.max(0.35, Math.min(2, Math.round((base + direction * 0.1) * 100) / 100)));
    setZoomMode('manual');
  };

  const sections = template.fields.reduce<string[]>((list, field) => {
    if (!list.includes(field.section)) list.push(field.section);
    return list;
  }, []);

  return (
    <PageTransition className="flex min-h-0 flex-col gap-4">
      <PageHeader
        title={template.name}
        titleAdornment={<StatusBadge tone="success" label="Template loaded" />}
        description="The configured letter is loaded. Edit the details and the preview updates."
      />

      <div className="grid items-stretch gap-4 lg:grid-cols-2">
        <section className="min-w-0 rounded-xl border bg-card shadow-xs">
          <h2 className="border-b px-4 py-3 text-sm font-semibold">Edit details</h2>
          <div className="space-y-5 p-4">
            {sections.map((section) => (
              <fieldset key={section} className="grid gap-3 sm:grid-cols-2">
                <legend className="mb-3 text-xs font-medium text-muted-foreground">
                  {section}
                </legend>
                {template.fields
                  .filter((field) => field.section === section)
                  .map((field) => {
                    const error = errors[field.key];
                    const id = `letter-${field.key}`;
                    return (
                      <div
                        key={field.key}
                        className={cn('space-y-1.5', field.type === 'textarea' && 'sm:col-span-2')}
                      >
                        <Label htmlFor={id}>
                          {field.label}
                          {field.required ? ' *' : ''}
                        </Label>
                        {field.type === 'textarea' ? (
                          <Textarea
                            id={id}
                            value={values[field.key] ?? ''}
                            aria-invalid={error ? true : undefined}
                            onChange={(event) => setField(field.key, event.target.value)}
                          />
                        ) : (
                          <Input
                            id={id}
                            type={
                              field.type === 'email'
                                ? 'email'
                                : field.type === 'date'
                                  ? 'date'
                                  : 'text'
                            }
                            value={values[field.key] ?? ''}
                            aria-invalid={error ? true : undefined}
                            onChange={(event) => setField(field.key, event.target.value)}
                          />
                        )}
                        {error && (
                          <p role="alert" className="text-xs text-destructive">
                            {error}
                          </p>
                        )}
                      </div>
                    );
                  })}
              </fieldset>
            ))}
          </div>
        </section>

        <section className="flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
            <h2 className="text-sm font-semibold">Live preview</h2>
            <div className="flex flex-wrap items-center gap-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => zoomBy(-1)}
                aria-label="Zoom out"
              >
                <Minus aria-hidden />
              </Button>
              <span className="w-12 text-center text-xs tabular-nums">
                {Math.round(scale * 100)}%
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => zoomBy(1)}
                aria-label="Zoom in"
              >
                <Plus aria-hidden />
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setZoomMode('width')}>
                Fit to width
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setZoomMode('page')}>
                Fit to page
              </Button>
            </div>
          </div>
          <div className="relative min-h-[28rem] flex-1">
            <div ref={viewportRef} className="absolute inset-0 overflow-auto bg-muted/40 p-4">
              <div
                className="mx-auto"
                style={{ width: PAGE_WIDTH * scale, height: PAGE_HEIGHT * scale }}
              >
                <iframe
                  title={`${template.name} preview`}
                  srcDoc={previewHtml}
                  className="origin-top-left border-0 bg-white shadow-sm"
                  style={{ width: PAGE_WIDTH, height: PAGE_HEIGHT, transform: `scale(${scale})` }}
                />
              </div>
            </div>
          </div>
          <div className="flex items-center justify-center gap-2 border-t px-3 py-2 text-xs">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-label="Previous page"
              disabled={currentPage === 0}
              onClick={() => setPage((value) => Math.max(0, value - 1))}
            >
              <ChevronLeft aria-hidden />
            </Button>
            <span className="tabular-nums">
              Page {currentPage + 1} / {pageCount}
            </span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-label="Next page"
              disabled={currentPage >= pageCount - 1}
              onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))}
            >
              <ChevronRight aria-hidden />
            </Button>
          </div>
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-3">
        <Button type="button" variant="outline" onClick={() => navigate(DOCUMENT_ROUTES.library)}>
          Cancel
        </Button>
        <Button type="button" variant="outline" onClick={() => setZoomMode('page')}>
          <Eye aria-hidden />
          Preview
        </Button>
        <Button type="button" variant="outline" onClick={download}>
          <Download aria-hidden />
          Download PDF
        </Button>
        <Button type="button" variant="outline" onClick={() => openDispatch('pdf')}>
          <Send aria-hidden />
          Send PDF
        </Button>
        <Button type="button" onClick={() => openDispatch('email')}>
          <Mail aria-hidden />
          Send Email
        </Button>
      </div>

      <SendMailDialog
        kind={dispatch}
        initial={mail}
        pdfDescription="The PDF uses the letter in the preview, including the approved header and footer."
        onClose={() => setDispatch(null)}
        onSend={sent}
      />
    </PageTransition>
  );
}
