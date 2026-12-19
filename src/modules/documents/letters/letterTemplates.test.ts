import { describe, expect, it } from 'vitest';

import {
  LETTER_TEMPLATES,
  letterDocumentHtml,
  letterHtml,
  letterValues,
  templateByPath,
  validateLetter,
} from './letterTemplates';

const formatDate = (value: string) => value;

describe('letter templates', () => {
  it('loads each document type from its route', () => {
    expect(templateByPath('/documents/letters/offer')?.name).toBe('Offer letter');
    expect(templateByPath('/documents/letters/appointment')?.name).toBe('Appointment letter');
    expect(templateByPath('/documents/letters/missing')).toBeUndefined();
    expect(new Set(LETTER_TEMPLATES.map((template) => template.path)).size).toBe(
      LETTER_TEMPLATES.length,
    );
  });

  it('keeps the offer annexure on a second page and escapes entered text', () => {
    const template = templateByPath('/documents/letters/offer');
    expect(template).toBeDefined();
    if (!template) return;
    const values = letterValues(
      template,
      {
        employeeName: 'Asha <script>',
        jobTitle: 'Designer',
        ctc: '₹10,00,000',
      },
      'Aetram Trades',
      formatDate,
    );
    const pages = letterHtml(template, values);

    expect(pages).toHaveLength(2);
    expect(pages[0]).toContain('Asha &lt;script&gt;');
    expect(pages[0]).not.toContain('<script>');
    expect(pages[1]).toContain('Annexure A');
    expect(letterDocumentHtml(pages)).toContain('break-before:page');
  });

  it('reports only the required fields that are still empty', () => {
    const template = templateByPath('/documents/letters/confirmation');
    expect(template).toBeDefined();
    if (!template) return;
    const errors = validateLetter(template, { workEmail: 'not-an-email', employeeName: 'Asha' });

    expect(errors.employeeName).toBeUndefined();
    expect(errors.workEmail).toMatch(/email/);
    expect(errors.designation).toMatch(/required/);
    expect(
      validateLetter(
        template,
        Object.fromEntries(
          template.fields.map((field) => [field.key, field.type === 'email' ? 'a@b.co' : 'value']),
        ),
      ),
    ).toEqual({});
  });
});
