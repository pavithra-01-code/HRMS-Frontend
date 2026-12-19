import aetramLogo from '@/assets/images/brand/aetram-logo.png';
import { cn } from '@/utils/cn';

export type EmailLookPreview = {
  brand?: string;
  logoSrc?: string | null;
  supportUrl?: string;
  supportLabel?: string;
  noteText?: string;
  footerTitle?: string;
  facebookUrl?: string;
  instagramUrl?: string;
  xUrl?: string;
  linkedInUrl?: string;
  showAutomatedNote?: boolean;
};

const DEFAULTS: Required<Omit<EmailLookPreview, 'logoSrc'>> & { logoSrc?: string | null } = {
  brand: 'AETRAM',
  logoSrc: null,
  supportUrl: 'mailto:support@aetramtrades.com',
  supportLabel: 'customer support',
  noteText: 'This is an automated message. Please do not reply to this email.',
  footerTitle: 'Stay connected!',
  facebookUrl: '#',
  instagramUrl: '#',
  xUrl: '#',
  linkedInUrl: '#',
  showAutomatedNote: true,
};

/** Strip HTML to editable plain text for HR (no HTML knowledge required). */
export function htmlToPlainText(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (!/<[a-z][\s\S]*>/i.test(trimmed)) return trimmed;
  return trimmed
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*p\s*>/gi, '\n\n')
    .replace(/<\/\s*div\s*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Turns plain text into simple HTML paragraphs; leaves existing HTML alone. */
export function normalizeEmailBodyHtml(body: string) {
  const trimmed = body.trim();
  if (!trimmed) {
    return '<p style="margin:0;color:#9a9a9a;font-style:italic;">Message body will appear here.</p>';
  }
  if (/<[a-z][\s\S]*>/i.test(trimmed)) return trimmed;
  return trimmed
    .split(/\n{2,}/)
    .map(
      (block) =>
        `<p style="margin:0 0 16px 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.65;color:#f0f0f0;">${block
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/\n/g, '<br />')}</p>`,
    )
    .join('');
}

type AetramEmailPreviewProps = {
  bodyHtml: string;
  className?: string;
  look?: EmailLookPreview;
};

/**
 * Configurable AETRAM email chrome (Header / Details / Footer) —
 * same pattern as Payslip Look.
 */
export function AetramEmailPreview({ bodyHtml, className, look }: AetramEmailPreviewProps) {
  const config = { ...DEFAULTS, ...look };
  const content = normalizeEmailBodyHtml(bodyHtml);
  const supportHref = config.supportUrl || DEFAULTS.supportUrl;
  const supportLabel = config.supportLabel || DEFAULTS.supportLabel;
  const note = config.showAutomatedNote
    ? `<p style="margin:28px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#f0f0f0;"><em>Note:</em><br /><em>${escapeHtml(config.noteText)} Need help? Contact our <a href="${escapeAttr(supportHref)}" style="color:#c9a227;text-decoration:underline;">${escapeHtml(supportLabel)}</a>.</em></p>`
    : '';

  const logoSrc = config.logoSrc?.trim()
    ? config.logoSrc.startsWith('data:')
      ? config.logoSrc
      : `data:image/png;base64,${config.logoSrc}`
    : aetramLogo;

  return (
    <div className={cn('overflow-hidden rounded-lg border border-[#2a2a2a] bg-[#111111]', className)}>
      <div className="mx-auto w-full max-w-[600px] bg-[#1a1a1a]">
        <div className="flex items-center justify-center bg-white px-6 py-[22px]">
          {config.logoSrc?.trim() || logoSrc === aetramLogo ? (
            <img
              src={logoSrc}
              alt={config.brand || 'AETRAM'}
              className="h-10 w-auto object-contain"
              style={config.logoSrc?.trim() ? undefined : { mixBlendMode: 'multiply' }}
            />
          ) : (
            <span className="text-[28px] font-bold tracking-[3px] text-[#c9a227]">{config.brand}</span>
          )}
        </div>

        <div
          className="bg-[#1a1a1a] px-9 py-10 text-left [&_a]:text-[#c9a227] [&_a]:underline [&_p]:mb-4 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[#f0f0f0] [&_strong]:font-bold [&_strong]:text-[#c9a227]"
          dangerouslySetInnerHTML={{ __html: `${content}${note}` }}
        />

        <div className="bg-[#1a1a1a] px-9">
          <div className="h-px w-full bg-[#c9a227]" />
        </div>

        <div className="bg-[#1a1a1a] px-9 pb-10 pt-7 text-center">
          <p className="mb-[18px] text-base font-bold text-[#c9a227]">{config.footerTitle}</p>
          <div className="flex items-center justify-center gap-4">
            {[
              { label: 'f', href: config.facebookUrl, title: 'Facebook' },
              { label: 'ig', href: config.instagramUrl, title: 'Instagram' },
              { label: 'X', href: config.xUrl, title: 'X' },
              { label: 'in', href: config.linkedInUrl, title: 'LinkedIn' },
            ].map((item) => (
              <a
                key={item.title}
                href={item.href || '#'}
                title={item.title}
                className="inline-flex size-7 items-center justify-center rounded border border-[#6a6a6a] text-[11px] font-bold text-[#b0b0b0] no-underline"
              >
                {item.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(value: string) {
  return escapeHtml(value).replace(/'/g, '&#39;');
}
