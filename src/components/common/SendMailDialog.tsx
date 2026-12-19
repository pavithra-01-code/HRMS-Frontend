import { useState } from 'react';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type SendKind = 'pdf' | 'email';

export interface MailDraft {
  to: string;
  cc: string;
  bcc: string;
  subject: string;
  message: string;
}

const FIELDS = [
  ['to', 'To', 'email'],
  ['cc', 'CC', 'text'],
  ['bcc', 'BCC', 'text'],
  ['subject', 'Subject', 'text'],
] as const;

function addresses(value: string) {
  return value
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

function MailForm({
  kind,
  initial,
  pdfDescription,
  onCancel,
  onSend,
}: {
  kind: SendKind;
  initial: MailDraft;
  pdfDescription: string;
  onCancel: () => void;
  onSend: (draft: MailDraft) => void;
}) {
  const [mail, setMail] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const send = () => {
    const next: Record<string, string> = {};
    if (!EMAIL_PATTERN.test(mail.to.trim())) next.to = 'Recipient is required';
    for (const key of ['cc', 'bcc'] as const) {
      if (addresses(mail[key]).some((address) => !EMAIL_PATTERN.test(address))) {
        next[key] = 'Enter valid email addresses, separated by commas';
      }
    }
    if (mail.subject.trim().length === 0) next.subject = 'Subject is required';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const params = new URLSearchParams();
    const cc = addresses(mail.cc).join(',');
    const bcc = addresses(mail.bcc).join(',');
    if (cc.length > 0) params.set('cc', cc);
    if (bcc.length > 0) params.set('bcc', bcc);
    params.set('subject', mail.subject.trim());
    params.set('body', mail.message);
    onSend(mail);
    window.location.href = `mailto:${encodeURIComponent(mail.to.trim())}?${params.toString()}`;
  };

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onCancel()}
      title={kind === 'email' ? 'Send email' : 'Send PDF'}
      description={
        kind === 'email'
          ? 'Review the message, then open it in your mail program.'
          : pdfDescription
      }
      width="xl"
      footer={
        <>
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" onClick={send}>
            {kind === 'email' ? 'Send email' : 'Send PDF'}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {FIELDS.map(([key, label, type]) => (
          <div key={key} className="space-y-1.5">
            <Label htmlFor={`mail-${key}`}>{label}</Label>
            <Input
              id={`mail-${key}`}
              type={type}
              value={mail[key]}
              aria-invalid={errors[key] ? true : undefined}
              onChange={(event) => setMail((current) => ({ ...current, [key]: event.target.value }))}
            />
            {errors[key] && (
              <p role="alert" className="text-xs text-destructive">
                {errors[key]}
              </p>
            )}
          </div>
        ))}
        <div className="space-y-1.5">
          <Label htmlFor="mail-message">Message</Label>
          <Textarea
            id="mail-message"
            className="max-h-48 min-h-28"
            value={mail.message}
            onChange={(event) => setMail((current) => ({ ...current, message: event.target.value }))}
          />
        </div>
      </div>
    </FormDialog>
  );
}

/** Recipient, CC, BCC, subject and message, then opens the user's mail program. */
export function SendMailDialog({
  kind,
  initial,
  pdfDescription = 'The PDF uses the document in the preview, including the approved header and footer.',
  onClose,
  onSend,
}: {
  /** Closed when null. */
  kind: SendKind | null;
  initial: MailDraft;
  pdfDescription?: string;
  onClose: () => void;
  /** Runs after the fields are valid, before the mail program opens. */
  onSend: (kind: SendKind, draft: MailDraft) => void;
}) {
  if (kind === null) return null;

  return (
    <MailForm
      kind={kind}
      initial={initial}
      pdfDescription={pdfDescription}
      onCancel={onClose}
      onSend={(draft) => {
        onSend(kind, draft);
        onClose();
      }}
    />
  );
}
