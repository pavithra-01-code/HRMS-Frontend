import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';

import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  AetramEmailPreview,
  htmlToPlainText,
} from '@/modules/settings-ops/components/AetramEmailPreview';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { systemApi, workspaceKeys, type EmailLook, type SaveEmailLook } from '@/services/hrms/workspace';
import { notify } from '@/services/notification/toast.service';

const DEFAULT_FOOTER_TITLE = 'Stay connected!';
const DEFAULT_NOTE = 'This is an automated message. Please do not reply to this email.';
const DEFAULT_SAMPLE_BODY =
  '333789\n\nThis verification code is valid for 10 minutes. Please do not share this code with anyone. If you did not request this verification, contact our customer support immediately.';

function blankLook(seed?: EmailLook | null): SaveEmailLook {
  return {
    brand: seed?.brand ?? 'AETRAM',
    logoBase64: seed?.logoBase64 ?? null,
    supportUrl: seed?.supportUrl ?? 'mailto:support@aetramtrades.com',
    supportLabel: seed?.supportLabel ?? 'customer support',
    noteText: seed?.noteText ?? DEFAULT_NOTE,
    sampleBody: htmlToPlainText(seed?.sampleBody ?? DEFAULT_SAMPLE_BODY) || DEFAULT_SAMPLE_BODY,
    footerTitle: seed?.footerTitle ?? DEFAULT_FOOTER_TITLE,
    facebookUrl: seed?.facebookUrl ?? '#',
    instagramUrl: seed?.instagramUrl ?? '#',
    xUrl: seed?.xUrl ?? '#',
    linkedInUrl: seed?.linkedInUrl ?? '#',
  };
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

/** Payslip-Look style Header / Details / Footer editor for company email chrome. */
export function EmailLookEditor() {
  const queryClient = useQueryClient();
  const lookQuery = useQuery({
    queryKey: workspaceKeys.emailLook,
    queryFn: systemApi.emailLook,
  });
  const [section, setSection] = useState<'header' | 'details' | 'footer'>('header');
  const [form, setForm] = useState<SaveEmailLook>(() => blankLook());

  useEffect(() => {
    if (lookQuery.data) setForm(blankLook(lookQuery.data));
  }, [lookQuery.data]);

  const save = useMutation({
    mutationFn: () => systemApi.saveEmailLook(form),
    onSuccess: async (saved) => {
      setForm(blankLook(saved));
      notify.success('Email look saved');
      await queryClient.invalidateQueries({ queryKey: workspaceKeys.emailLook });
    },
    onError: (error) => notify.error(error, 'Could not save email look'),
  });

  const saved = blankLook(lookQuery.data);
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);

  if (lookQuery.isLoading) return <LoadingState variant="rows" />;
  if (lookQuery.isError) {
    return (
      <EmptyState title="Could not load email look" description={getErrorMessage(lookQuery.error)} />
    );
  }

  return (
    <section className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
        <nav className="rounded-2xl border bg-card p-3">
          <p className="px-2 pb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Design &amp; layout
          </p>
          {(
            [
              ['header', 'Header'],
              ['details', 'Details'],
              ['footer', 'Footer'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${
                section === key ? 'bg-primary/10 font-medium' : ''
              }`}
              onClick={() => setSection(key)}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="space-y-4 rounded-2xl border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Email Look</h2>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setForm({
                    ...form,
                    footerTitle: DEFAULT_FOOTER_TITLE,
                    noteText: DEFAULT_NOTE,
                    facebookUrl: '#',
                    instagramUrl: '#',
                    xUrl: '#',
                    linkedInUrl: '#',
                    supportUrl: 'mailto:support@aetramtrades.com',
                    supportLabel: 'customer support',
                  })
                }
              >
                Reset footer
              </Button>
              <Button
                type="button"
                disabled={!dirty || save.isPending}
                onClick={() => save.mutate()}
              >
                {save.isPending ? 'Saving…' : 'Save Settings'}
              </Button>
            </div>
          </div>

          {section === 'header' ? (
            <div className="grid gap-3">
              <Field label="Brand name">
                <Input
                  maxLength={80}
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  placeholder="AETRAM"
                />
              </Field>
              <Field label="Logo">
                <Input
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    if (!file) return;
                    if (file.size > 300_000) {
                      notify.warning('Logo must be under 300 KB');
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = () => {
                      const text = String(reader.result ?? '');
                      const base64 = text.includes(',') ? text.slice(text.indexOf(',') + 1) : text;
                      setForm((current) => ({ ...current, logoBase64: base64 }));
                    };
                    reader.readAsDataURL(file);
                  }}
                />
                {form.logoBase64 ? (
                  <div className="flex items-center gap-3">
                    <img
                      src={`data:image/png;base64,${form.logoBase64}`}
                      alt=""
                      className="h-10 w-auto rounded border bg-white object-contain p-1"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setForm({ ...form, logoBase64: '' })}
                    >
                      Remove logo
                    </Button>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No custom logo yet. The default AETRAM mark is used until you upload a PNG or JPEG under 300 KB.
                  </p>
                )}
              </Field>
            </div>
          ) : null}

          {section === 'details' ? (
            <div className="grid gap-3">
              <Field label="Sample / default message body">
                <Textarea
                  rows={10}
                  value={form.sampleBody}
                  onChange={(e) => setForm({ ...form, sampleBody: e.target.value })}
                  placeholder={'Example:\n333789\n\nThis verification code is valid for 10 minutes…'}
                  className="font-sans text-sm leading-relaxed"
                />
                <p className="text-xs text-muted-foreground">
                  Plain text only — blank lines start a new paragraph. The preview formats it
                  automatically. Individual email templates can override this when sent.
                </p>
              </Field>
              <Field label="Support link label">
                <Input
                  maxLength={60}
                  value={form.supportLabel}
                  onChange={(e) => setForm({ ...form, supportLabel: e.target.value })}
                />
              </Field>
              <Field label="Support URL">
                <Input
                  maxLength={300}
                  value={form.supportUrl}
                  onChange={(e) => setForm({ ...form, supportUrl: e.target.value })}
                  placeholder="mailto:support@…"
                />
              </Field>
              <Field label="Automated note">
                <Textarea
                  rows={3}
                  maxLength={400}
                  value={form.noteText}
                  onChange={(e) => setForm({ ...form, noteText: e.target.value })}
                />
              </Field>
            </div>
          ) : null}

          {section === 'footer' ? (
            <div className="grid gap-3">
              <Field label="Footer title">
                <Input
                  maxLength={80}
                  value={form.footerTitle}
                  onChange={(e) => setForm({ ...form, footerTitle: e.target.value })}
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Facebook URL">
                  <Input value={form.facebookUrl} onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })} />
                </Field>
                <Field label="Instagram URL">
                  <Input value={form.instagramUrl} onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })} />
                </Field>
                <Field label="X URL">
                  <Input value={form.xUrl} onChange={(e) => setForm({ ...form, xUrl: e.target.value })} />
                </Field>
                <Field label="LinkedIn URL">
                  <Input value={form.linkedInUrl} onChange={(e) => setForm({ ...form, linkedInUrl: e.target.value })} />
                </Field>
              </div>
            </div>
          ) : null}

          <p className="text-xs text-muted-foreground">
            Reset footer restores the standard title, note and social placeholders. Brand, logo and sample body stay until you edit them.
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          Preview uses this header, details and footer. Named email templates supply their own message body when sent.
        </p>
        <AetramEmailPreview
          bodyHtml={form.sampleBody}
          look={{
            brand: form.brand,
            logoSrc: form.logoBase64,
            supportUrl: form.supportUrl,
            supportLabel: form.supportLabel,
            noteText: form.noteText,
            footerTitle: form.footerTitle,
            facebookUrl: form.facebookUrl,
            instagramUrl: form.instagramUrl,
            xUrl: form.xUrl,
            linkedInUrl: form.linkedInUrl,
          }}
        />
      </div>
    </section>
  );
}
