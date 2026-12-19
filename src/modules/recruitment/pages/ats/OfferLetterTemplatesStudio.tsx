import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  atsApi,
  type AtsOfferLetterSections,
  type AtsOfferLetterTemplate,
  type AtsOfferLetterTemplateSave,
  type AtsOfferLetterTermField,
} from '@/services/hrms/ats';
import { http } from '@/services/hrms/client';
import { notify } from '@/services/notification/toast.service';

import {
  DEFAULT_OFFER_SECTIONS,
  DEFAULT_TERM_FIELDS,
  OfferLetterPreview,
} from './OfferLetterPreview';

type StudioSection = 'letterhead' | 'sections' | 'terms' | 'body' | 'signoff';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5 text-sm">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function normalizeSections(sections?: AtsOfferLetterSections | null): AtsOfferLetterSections {
  return { ...DEFAULT_OFFER_SECTIONS, ...(sections ?? {}) };
}

function normalizeTerms(fields?: AtsOfferLetterTermField[] | null): AtsOfferLetterTermField[] {
  if (!fields?.length) return DEFAULT_TERM_FIELDS.map((row) => ({ ...row }));
  return fields.map((row) => ({ ...row }));
}

function toSave(detail: AtsOfferLetterTemplate): AtsOfferLetterTemplateSave {
  return {
    templateId: detail.id,
    code: detail.code,
    name: detail.name,
    description: detail.description ?? '',
    letterType: detail.letterType,
    layoutStyle: detail.layoutStyle,
    isDefault: detail.isDefault,
    isActive: detail.isActive,
    confidentialLabel: detail.confidentialLabel,
    documentTitle: detail.documentTitle,
    brand: detail.brand,
    place: detail.place,
    officeAddress: detail.officeAddress,
    workingHours: detail.workingHours,
    introHtml: detail.introHtml,
    bullets: [...(detail.bullets ?? [])],
    bodyHtml: detail.bodyHtml,
    closingHtml: detail.closingHtml,
    hrName: detail.hrName,
    hrTitle: detail.hrTitle,
    showCandidateSignBlock: detail.showCandidateSignBlock,
    candidateSignLabel: detail.candidateSignLabel,
    logoBase64: detail.logoBase64 ?? null,
    gstin: detail.gstin ?? '',
    cin: detail.cin ?? '',
    email: detail.email ?? '',
    phone: detail.phone ?? '',
    website: detail.website ?? '',
    footerAddress: detail.footerAddress ?? detail.officeAddress ?? '',
    sections: normalizeSections(detail.sections),
    termFields: normalizeTerms(detail.termFields),
  };
}

export function OfferLetterTemplatesStudio() {
  const client = useQueryClient();
  const cardsQuery = useQuery({
    queryKey: ['ats', 'offer-letter-templates'],
    queryFn: atsApi.offerLetterTemplates,
  });
  const cards = cardsQuery.data ?? [];
  const defaultId = cards.find((row) => row.isDefault)?.id ?? cards[0]?.id ?? '';
  const [selectedId, setSelectedId] = useState(defaultId);
  const [section, setSection] = useState<StudioSection>('letterhead');
  const [form, setForm] = useState<AtsOfferLetterTemplateSave | null>(null);
  const [useSampleData, setUseSampleData] = useState(true);

  useEffect(() => {
    if (!selectedId && defaultId) setSelectedId(defaultId);
  }, [defaultId, selectedId]);

  const detailQuery = useQuery({
    queryKey: ['ats', 'offer-letter-templates', selectedId],
    queryFn: () => atsApi.offerLetterTemplate(selectedId),
    enabled: Boolean(selectedId),
  });

  useEffect(() => {
    if (detailQuery.data) setForm(toSave(detailQuery.data));
  }, [detailQuery.data]);

  const saved = detailQuery.data ? toSave(detailQuery.data) : null;
  const dirty = useMemo(
    () => Boolean(form && saved && JSON.stringify(form) !== JSON.stringify(saved)),
    [form, saved],
  );

  const invalidate = async () => {
    await client.invalidateQueries({ queryKey: ['ats', 'offer-letter-templates'] });
  };

  const save = useMutation({
    mutationFn: () => {
      if (!form) throw new Error('Nothing to save');
      return atsApi.saveOfferLetterTemplate({
        ...form,
        templateId: selectedId || form.templateId,
        showCandidateSignBlock: form.sections?.showCandidateSign ?? form.showCandidateSignBlock,
      });
    },
    onSuccess: async (savedRow) => {
      notify.success('Offer letter template saved');
      setForm(toSave(savedRow));
      setSelectedId(savedRow.id);
      await invalidate();
    },
    onError: (error: Error) => notify.error(error.message),
  });

  const setDefault = useMutation({
    mutationFn: (id: string) => atsApi.setDefaultOfferLetterTemplate(id),
    onSuccess: async () => {
      notify.success('Default offer letter template updated');
      await invalidate();
    },
    onError: (error: Error) => notify.error(error.message),
  });

  const setActive = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      atsApi.setOfferLetterTemplateActive(id, isActive),
    onSuccess: async () => {
      notify.success('Template status updated');
      await invalidate();
    },
    onError: (error: Error) => notify.error(error.message),
  });

  const previewPdf = async (id: string) => {
    const previewWindow = window.open('about:blank', '_blank');
    try {
      const response = await http.get(atsApi.previewOfferLetterTemplatePdfUrl(id), {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(response.data as Blob);
      if (previewWindow && !previewWindow.closed) previewWindow.location.href = url;
      else window.location.assign(url);
    } catch (error) {
      previewWindow?.close();
      notify.error(error instanceof Error ? error.message : 'Could not open PDF preview');
    }
  };

  const toggleSection = (key: keyof AtsOfferLetterSections, checked: boolean) => {
    setForm((current) => {
      if (!current) return current;
      const sections = { ...normalizeSections(current.sections), [key]: checked };
      return {
        ...current,
        sections,
        showCandidateSignBlock: key === 'showCandidateSign' ? checked : current.showCandidateSignBlock,
      };
    });
  };

  if (cardsQuery.isLoading) return <LoadingState label="Loading offer letter templates…" />;

  const sections = form ? normalizeSections(form.sections) : DEFAULT_OFFER_SECTIONS;
  const termFields = form ? normalizeTerms(form.termFields) : DEFAULT_TERM_FIELDS;

  const selectedCard = cards.find((c) => c.id === selectedId) ?? cards[0] ?? null;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/80 bg-card/70 p-1.5">
        <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Offer letter templates">
          {cards.map((card) => {
            const selected = card.id === selectedId;
            return (
              <button
                key={card.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setSelectedId(card.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  selected
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                }`}
              >
                <span className="truncate max-w-[220px]">{card.name}</span>
                {card.isDefault ? (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      selected ? 'bg-black/20 text-primary-foreground' : 'bg-emerald-500/15 text-emerald-400'
                    }`}
                  >
                    Default
                  </span>
                ) : null}
                {!card.isActive ? (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] ${
                      selected ? 'bg-black/20 text-primary-foreground' : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    Inactive
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {selectedCard ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="hidden text-[11px] text-muted-foreground sm:inline">
              {selectedCard.code} · {selectedCard.letterType}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 px-2.5 text-xs"
              onClick={() => void previewPdf(selectedCard.id)}
            >
              Preview PDF
            </Button>
            {!selectedCard.isDefault ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 px-2.5 text-xs"
                disabled={setDefault.isPending || !selectedCard.isActive}
                onClick={() => setDefault.mutate(selectedCard.id)}
              >
                Set Default
              </Button>
            ) : null}
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 px-2.5 text-xs"
              disabled={setActive.isPending || (selectedCard.isDefault && selectedCard.isActive)}
              onClick={() => setActive.mutate({ id: selectedCard.id, isActive: !selectedCard.isActive })}
            >
              {selectedCard.isActive ? 'Deactivate' : 'Activate'}
            </Button>
          </div>
        ) : null}
      </div>

      {form && selectedId ? (
        <>
          <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
            <nav className="rounded-2xl border bg-card p-3">
              <p className="px-2 pb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Offer Letter Studio
              </p>
              {(
                [
                  ['letterhead', '1. Brand & Letterhead'],
                  ['sections', '2. Layout & Sections'],
                  ['terms', '3. Offer Term Fields'],
                  ['body', '4. Letter Body'],
                  ['signoff', '5. Sign-off & Footer'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`block w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm ${
                    section === key ? 'bg-primary/10 font-medium text-primary' : 'hover:bg-muted/60'
                  }`}
                  onClick={() => setSection(key)}
                >
                  {label}
                </button>
              ))}
            </nav>

            <div className="space-y-4 rounded-2xl border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">Offer Letter Configuration</h2>
                  <p className="text-xs text-muted-foreground">
                    Configure letterhead, sections, and terms. Live preview updates as you edit.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={() => void previewPdf(selectedId)}>
                    Preview PDF
                  </Button>
                  <Button type="button" disabled={!dirty || save.isPending} onClick={() => save.mutate()}>
                    {save.isPending ? 'Saving…' : 'Save Settings'}
                  </Button>
                </div>
              </div>

              {detailQuery.isLoading ? <LoadingState label="Loading template…" /> : null}

              {section === 'letterhead' && (
                <div className="grid gap-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Template code">
                      <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
                    </Field>
                    <Field label="Template name">
                      <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    </Field>
                  </div>
                  <Field label="Company / brand">
                    <Input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
                  </Field>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="GSTIN">
                      <Input value={form.gstin ?? ''} onChange={(e) => setForm({ ...form, gstin: e.target.value })} />
                    </Field>
                    <Field label="CIN">
                      <Input value={form.cin ?? ''} onChange={(e) => setForm({ ...form, cin: e.target.value })} />
                    </Field>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Document title">
                      <Input
                        value={form.documentTitle}
                        onChange={(e) => setForm({ ...form, documentTitle: e.target.value })}
                      />
                    </Field>
                    <Field label="Confidential label">
                      <Input
                        value={form.confidentialLabel}
                        onChange={(e) => setForm({ ...form, confidentialLabel: e.target.value })}
                      />
                    </Field>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Place">
                      <Input value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })} />
                    </Field>
                    <Field label="Working hours">
                      <Input
                        value={form.workingHours}
                        onChange={(e) => setForm({ ...form, workingHours: e.target.value })}
                      />
                    </Field>
                  </div>
                  <Field label="Office address">
                    <Textarea
                      rows={2}
                      value={form.officeAddress}
                      onChange={(e) => setForm({ ...form, officeAddress: e.target.value })}
                    />
                  </Field>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Email">
                      <Input value={form.email ?? ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                    </Field>
                    <Field label="Phone">
                      <Input value={form.phone ?? ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                    </Field>
                    <Field label="Website">
                      <Input
                        value={form.website ?? ''}
                        onChange={(e) => setForm({ ...form, website: e.target.value })}
                      />
                    </Field>
                  </div>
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
                          setForm((current) => (current ? { ...current, logoBase64: base64 } : current));
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                    {form.logoBase64 ? (
                      <div className="mt-2 flex items-center gap-3">
                        <img
                          src={`data:image/png;base64,${form.logoBase64}`}
                          alt=""
                          className="h-10 w-auto rounded border bg-white object-contain p-1"
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setForm({ ...form, logoBase64: null })}
                        >
                          Remove
                        </Button>
                      </div>
                    ) : null}
                  </Field>
                </div>
              )}

              {section === 'sections' && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {(
                    [
                      ['showConfidential', 'Confidential banner', 'Shows “Strictly Private & Confidential” at the top.'],
                      ['showBullets', 'Offer term bullets', 'Shows Position / Duration / Hours / Stipend list.'],
                      ['showTerms', 'Terms & closing paragraphs', 'Shows body and closing letter copy.'],
                      ['showHrSign', 'HR signature block', 'Shows HR name and title on the left.'],
                      ['showCandidateSign', 'Candidate signature block', 'Shows Intern Name / Signature lines.'],
                      ['showFooterBar', 'Footer contact bar', 'Dark footer with address, email, web, phone.'],
                    ] as const
                  ).map(([key, title, hint]) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3 hover:bg-muted/40"
                    >
                      <div className="space-y-0.5">
                        <p className="text-sm font-medium">{title}</p>
                        <p className="text-xs text-muted-foreground">{hint}</p>
                      </div>
                      <Switch
                        checked={sections[key]}
                        onCheckedChange={(checked) => toggleSection(key, Boolean(checked))}
                      />
                    </label>
                  ))}
                </div>
              )}

              {section === 'terms' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-muted-foreground">
                      Customize offer term labels and value templates. Disabled rows stay hidden on preview and PDF.
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={termFields.length >= 8}
                      onClick={() =>
                        setForm({
                          ...form,
                          termFields: [
                            ...termFields,
                            { key: 'Custom', label: 'Custom term', enabled: true, valueTemplate: '{{Custom}}' },
                          ],
                        })
                      }
                    >
                      <Plus className="size-4" />
                      Add term
                    </Button>
                  </div>
                  {termFields.map((row, index) => (
                    <div
                      key={`${row.key}-${index}`}
                      className="grid items-center gap-2 rounded-xl border p-2.5 sm:grid-cols-[140px_1fr_1fr_auto_auto]"
                    >
                      <Input
                        value={row.key}
                        placeholder="Key"
                        onChange={(e) => {
                          const next = [...termFields];
                          next[index] = { ...row, key: e.target.value };
                          setForm({ ...form, termFields: next });
                        }}
                      />
                      <Input
                        value={row.label}
                        placeholder="Label"
                        onChange={(e) => {
                          const next = [...termFields];
                          next[index] = { ...row, label: e.target.value };
                          setForm({ ...form, termFields: next });
                        }}
                      />
                      <Input
                        value={row.valueTemplate}
                        placeholder="{{Position}}"
                        onChange={(e) => {
                          const next = [...termFields];
                          next[index] = { ...row, valueTemplate: e.target.value };
                          setForm({ ...form, termFields: next });
                        }}
                      />
                      <label className="flex items-center gap-2 text-xs">
                        <Switch
                          checked={row.enabled}
                          onCheckedChange={(checked) => {
                            const next = [...termFields];
                            next[index] = { ...row, enabled: Boolean(checked) };
                            setForm({ ...form, termFields: next });
                          }}
                        />
                        On
                      </label>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setForm({
                            ...form,
                            termFields: termFields.filter((_, i) => i !== index),
                          })
                        }
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {section === 'body' && (
                <div className="grid gap-3">
                  <Field label="Introduction">
                    <Textarea
                      rows={5}
                      value={form.introHtml}
                      onChange={(e) => setForm({ ...form, introHtml: e.target.value })}
                    />
                  </Field>
                  <Field label="Terms / body">
                    <Textarea
                      rows={6}
                      value={form.bodyHtml}
                      onChange={(e) => setForm({ ...form, bodyHtml: e.target.value })}
                    />
                  </Field>
                  <Field label="Closing">
                    <Textarea
                      rows={4}
                      value={form.closingHtml}
                      onChange={(e) => setForm({ ...form, closingHtml: e.target.value })}
                    />
                  </Field>
                </div>
              )}

              {section === 'signoff' && (
                <div className="grid gap-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="HR name">
                      <Input value={form.hrName} onChange={(e) => setForm({ ...form, hrName: e.target.value })} />
                    </Field>
                    <Field label="HR title">
                      <Input value={form.hrTitle} onChange={(e) => setForm({ ...form, hrTitle: e.target.value })} />
                    </Field>
                  </div>
                  <Field label="Candidate sign label">
                    <Input
                      value={form.candidateSignLabel}
                      onChange={(e) => setForm({ ...form, candidateSignLabel: e.target.value })}
                    />
                  </Field>
                  <Field label="Footer address">
                    <Textarea
                      rows={2}
                      value={form.footerAddress ?? ''}
                      onChange={(e) => setForm({ ...form, footerAddress: e.target.value })}
                    />
                  </Field>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.isDefault}
                      onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                    />
                    Mark as default on save
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    />
                    Active
                  </label>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold">
                  Live Offer Letter Preview ({form.name || 'Template'})
                </h3>
                <p className="text-xs text-muted-foreground">
                  Aetram letterhead preview — use Preview PDF for the exact print layout.
                </p>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                <Switch checked={useSampleData} onCheckedChange={(checked) => setUseSampleData(Boolean(checked))} />
                Preview with sample candidate data
              </label>
            </div>
            <OfferLetterPreview
              useSampleData={useSampleData}
              model={{
                confidentialLabel: form.confidentialLabel,
                documentTitle: form.documentTitle,
                brand: form.brand,
                place: form.place,
                officeAddress: form.officeAddress,
                workingHours: form.workingHours,
                introHtml: form.introHtml,
                bodyHtml: form.bodyHtml,
                closingHtml: form.closingHtml,
                hrName: form.hrName,
                hrTitle: form.hrTitle,
                showCandidateSignBlock: form.showCandidateSignBlock,
                candidateSignLabel: form.candidateSignLabel,
                logoBase64: form.logoBase64,
                gstin: form.gstin,
                cin: form.cin,
                email: form.email,
                phone: form.phone,
                website: form.website,
                footerAddress: form.footerAddress,
                sections,
                termFields,
              }}
            />
          </div>
        </>
      ) : null}
    </section>
  );
}
