import type { AtsOfferLetterSections, AtsOfferLetterTermField } from '@/services/hrms/ats';

const GOLD = '#B8943A';
const FOOTER_BG = '#373737';

export type OfferLetterPreviewModel = {
  confidentialLabel: string;
  documentTitle: string;
  brand: string;
  place: string;
  officeAddress: string;
  workingHours: string;
  introHtml: string;
  bodyHtml: string;
  closingHtml: string;
  hrName: string;
  hrTitle: string;
  showCandidateSignBlock: boolean;
  candidateSignLabel: string;
  logoBase64?: string | null;
  gstin?: string;
  cin?: string;
  email?: string;
  phone?: string;
  website?: string;
  footerAddress?: string;
  sections: AtsOfferLetterSections;
  termFields: AtsOfferLetterTermField[];
};

const SAMPLE: Record<string, string> = {
  CandidateName: 'Mr V Ramakrishnan',
  Position: 'Intern – Developer',
  StartDate: '04-Nov-2026',
  EndDate: '03-Feb-2027',
  DurationDays: '90',
  StipendOrCtc: '₹6000 per month',
  ReportingManager: 'Mr. Anand Mariarathinam – Team Lead',
  OfferDate: '17-Nov-2026',
};

function applyMerge(template: string, values: Record<string, string>, useSample: boolean) {
  let result = template ?? '';
  const keys = new Set([
    ...Object.keys(values),
    ...Object.keys(SAMPLE),
  ]);
  for (const key of keys) {
    const sample = SAMPLE[key] ?? values[key] ?? '';
    const replacement = useSample ? (values[key] || sample || `{{${key}}}`) : `{{${key}}}`;
    result = result.replaceAll(new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'gi'), replacement);
  }
  return result;
}

function paragraphs(text: string) {
  return (text || '')
    .replace(/\r\n/g, '\n')
    .split(/\n\n+/)
    .map((block) => block.trim())
    .filter(Boolean);
}

export function OfferLetterPreview({
  model,
  useSampleData,
}: {
  model: OfferLetterPreviewModel;
  useSampleData: boolean;
}) {
  const values: Record<string, string> = {
    WorkingHours: model.workingHours,
    OfficeAddress: model.officeAddress,
    Brand: model.brand,
    Place: model.place,
    HrName: model.hrName,
    HrTitle: model.hrTitle,
  };

  const candidateName = useSampleData ? SAMPLE.CandidateName : '{{CandidateName}}';
  const offerDate = useSampleData ? SAMPLE.OfferDate : '{{OfferDate}}';
  const place = useSampleData ? (model.place || 'Chennai') : (model.place || '{{Place}}');

  const termLines = model.termFields
    .filter((row) => row.enabled)
    .map((row) => `${row.label}: ${applyMerge(row.valueTemplate, values, useSampleData)}`);

  const intro = paragraphs(applyMerge(model.introHtml, values, useSampleData));
  const body = paragraphs(applyMerge(model.bodyHtml, values, useSampleData));
  const closing = paragraphs(applyMerge(model.closingHtml, values, useSampleData));
  const logoSrc = model.logoBase64
    ? model.logoBase64.startsWith('data:')
      ? model.logoBase64
      : `data:image/png;base64,${model.logoBase64}`
    : null;
  const footerAddress = model.footerAddress || model.officeAddress;
  const contact = [model.email, model.website, model.phone].filter(Boolean).join('  |  ');

  return (
    <div className="overflow-x-auto rounded-xl border bg-[#f7f7f5] p-3 sm:p-5">
      <article
        className="mx-auto flex min-h-[720px] w-full max-w-[760px] flex-col bg-white text-[#1a1a1a] shadow-sm"
        style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
      >
        <div style={{ height: 4, background: GOLD }} />

        <div className="flex items-start justify-between gap-4 px-6 pt-4 sm:px-8">
          <div className="min-w-[120px]">
            {logoSrc ? (
              <img src={logoSrc} alt="" className="h-10 w-auto object-contain" />
            ) : (
              <div className="text-lg font-semibold tracking-[0.2em]" style={{ color: GOLD }}>
                AETRAM
              </div>
            )}
          </div>
          <div className="text-right text-[11px] leading-relaxed" style={{ color: '#555' }}>
            <div className="text-sm font-semibold" style={{ color: GOLD }}>{model.brand}</div>
            {model.gstin ? <div>GSTIN: {model.gstin}</div> : null}
            {model.cin ? <div>CIN: {model.cin}</div> : null}
          </div>
        </div>
        <div className="mx-6 mt-3 sm:mx-8" style={{ height: 2, background: GOLD }} />

        <div className="flex-1 space-y-3 px-6 py-5 text-[13px] leading-relaxed sm:px-8">
          {model.sections.showConfidential && model.confidentialLabel ? (
            <p className="text-center text-[12px] italic text-[#666]">{model.confidentialLabel}</p>
          ) : null}

          <h2 className="text-center text-[18px] font-bold">{model.documentTitle}</h2>

          <div>
            <div><span className="font-bold">Date:</span> {offerDate}</div>
            <div><span className="font-bold">Place:</span> {place}</div>
          </div>

          <p>Dear {candidateName},</p>

          {intro.map((block) => (
            <p key={block.slice(0, 24)} className="text-justify whitespace-pre-wrap">{block}</p>
          ))}

          {model.sections.showBullets && termLines.length > 0 ? (
            <ul className="list-disc space-y-1 pl-5">
              {termLines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          ) : null}

          {model.sections.showTerms ? (
            <>
              {body.map((block) => (
                <p key={block.slice(0, 24)} className="text-justify whitespace-pre-wrap">{block}</p>
              ))}
              {closing.map((block) => (
                <p key={block.slice(0, 24)} className="text-justify whitespace-pre-wrap">{block}</p>
              ))}
            </>
          ) : null}

          <p className="pt-2">Sincerely,</p>

          <div className="grid grid-cols-2 gap-4 pt-8">
            <div className="min-h-[64px] whitespace-pre-line text-sm">
              {model.sections.showHrSign ? `${model.hrName}\n${model.hrTitle}` : null}
            </div>
            <div className="min-h-[64px] whitespace-pre-line text-right text-sm">
              {model.sections.showCandidateSign && model.showCandidateSignBlock
                ? `${model.candidateSignLabel} Name: ____________________\n${model.candidateSignLabel} Signature: ____________________`
                : null}
            </div>
          </div>
        </div>

        {model.sections.showFooterBar ? (
          <div className="mt-auto px-4 py-3 text-center text-[10px] leading-snug text-white" style={{ background: FOOTER_BG, borderTop: `2px solid ${GOLD}` }}>
            {footerAddress ? <div>{footerAddress}</div> : null}
            {contact ? <div className="mt-1 opacity-90">{contact}</div> : null}
          </div>
        ) : (
          <div className="h-3" />
        )}
      </article>
    </div>
  );
}

export const DEFAULT_OFFER_SECTIONS: AtsOfferLetterSections = {
  showConfidential: true,
  showBullets: true,
  showTerms: true,
  showHrSign: true,
  showCandidateSign: true,
  showFooterBar: true,
};

export const DEFAULT_TERM_FIELDS: AtsOfferLetterTermField[] = [
  { key: 'Position', label: 'Position', enabled: true, valueTemplate: '{{Position}}' },
  { key: 'Duration', label: 'Duration', enabled: true, valueTemplate: '{{StartDate}} to {{EndDate}} ({{DurationDays}} Days)' },
  { key: 'WorkingHours', label: 'Working Hours', enabled: true, valueTemplate: '{{WorkingHours}}' },
  { key: 'StipendOrCtc', label: 'Stipend', enabled: true, valueTemplate: '{{StipendOrCtc}}' },
  { key: 'ReportingManager', label: 'Reporting Manager', enabled: false, valueTemplate: '{{ReportingManager}}' },
];
