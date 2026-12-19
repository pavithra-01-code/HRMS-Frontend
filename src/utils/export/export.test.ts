import { describe, expect, it } from 'vitest';

import type { ExportColumn } from './export.types';
import { documentHtml, toPrintableHtml } from './exportPdf';
import { toXlsx } from './exportXlsx';
import { amountInWords, payslipHtml } from './payslip';
import { crc32, createZip } from './zip';

interface Row {
  name: string;
  amount?: number;
}

const COLUMNS: ExportColumn<Row>[] = [
  { header: 'Name', value: (row) => row.name },
  {
    header: 'Amount',
    value: (row) => row.amount,
    display: (row) => (row.amount === undefined ? '' : `₹${row.amount}`),
  },
];
const ROWS: Row[] = [{ name: 'PF <ECR> & co', amount: 226800 }, { name: 'Renewal' }];

const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

describe('zip', () => {
  it('computes the standard CRC-32', () => {
    expect(crc32(new TextEncoder().encode('hello'))).toBe(0x3610a686);
  });

  it('writes local headers, a central directory and an end record', () => {
    const zip = createZip([{ name: 'a.txt', data: new TextEncoder().encode('hi') }]);
    const view = new DataView(zip.buffer);
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    expect(view.getUint32(zip.length - 22, true)).toBe(0x06054b50);
    expect(view.getUint16(zip.length - 12, true)).toBe(1);
  });
});

describe('toXlsx', () => {
  it('keeps numbers numeric, escapes text and skips empty cells', () => {
    const xml = text(toXlsx('Filed', ROWS, COLUMNS));
    expect(xml).toContain('<c r="B2"><v>226800</v></c>');
    expect(xml).toContain('PF &lt;ECR&gt; &amp; co');
    expect(xml).not.toContain('r="B3"');
    expect(xml).toContain('<sheet name="Filed"');
  });
});

describe('toPrintableHtml', () => {
  it('uses display text and escapes markup', () => {
    const html = toPrintableHtml('Calendar', ROWS, COLUMNS, { filename: 'cal' });
    expect(html).toContain('<td>₹226800</td>');
    expect(html).toContain('PF &lt;ECR&gt; &amp; co');
    expect(html).toContain('<title>cal</title>');
    expect(html).toContain('class="pdf-header"');
    expect(html).toContain('class="pdf-footer"');
    expect(html).toContain('alt="Aetram"');
    expect(html).toContain('size: A4 landscape');
  });

  it('prints letters in portrait with the same banners', () => {
    const html = documentHtml('OFR-2026-042.pdf', '<p>Dear Shruti,</p>', 'portrait');
    expect(html).toContain('size: A4 portrait');
    expect(html).toContain('class="pdf-header"');
    expect(html).toContain('class="pdf-footer"');
    expect(html).toContain('Dear Shruti,');
  });
});

describe('payslip', () => {
  it('writes amounts in the Indian system', () => {
    expect(amountInWords(84250)).toBe('Indian Rupee Eighty-Four Thousand Two Hundred Fifty Only');
    expect(amountInWords(1_84_200)).toBe(
      'Indian Rupee One Lakh Eighty-Four Thousand Two Hundred Only',
    );
    expect(amountInWords(2_05_00_000.5)).toBe(
      'Indian Rupee Two Crore Five Lakh and Fifty Paise Only',
    );
    expect(amountInWords(0)).toBe('Indian Rupee Zero Only');
  });

  it('pairs earnings with deductions and totals net pay', () => {
    const html = payslipHtml({
      filename: 'payslip.pdf',
      period: 'September 2026',
      payDate: '30/09/2026',
      employee: { name: 'Neha <Kapoor>', code: 'AET-1042' },
      paidDays: 30,
      daysInMonth: 30,
      earnings: [
        { label: 'Basic', amount: 60000, ytd: 360000 },
        { label: 'HRA', amount: 30000, ytd: 180000 },
      ],
      deductions: [{ label: 'Income Tax (TDS)', amount: 9400, ytd: 56400 }],
    });
    expect(html).toContain('Neha &lt;Kapoor&gt;');
    expect(html).toContain('Payslip for the month');
    expect(html).toContain('<th class="num">YTD</th>');
    expect(html).toContain('₹90,000.00');
    expect(html).toContain('₹80,600.00');
    expect(html).toContain('Indian Rupee Eighty Thousand Six Hundred Only');
    expect(html).toContain('<td class="num">₹5,40,000.00</td>');
  });
});
