import { escapeHtml } from '@/utils/export/exportPdf';

import type { CtcBreakup, CtcComponent } from './ctcBreakup';

export interface OfferLetterInput {
  companyName: string;
  date: string;
  code: string;
  greetingName: string;
  jobTitle: string;
  department: string;
  location: string;
  reportingTo: string;
  grade: string;
  ctc: string;
  joining: string;
  expiry: string;
  createdBy: string;
  breakup: CtcBreakup;
  money: (amount: number) => string;
}

const lines = (title: string, items: readonly CtcComponent[], money: (amount: number) => string) =>
  items.length === 0
    ? ''
    : `<tr><th colspan="3">${escapeHtml(title)}</th></tr>${items
        .map(
          (item) =>
            `<tr><td>${escapeHtml(item.label)}</td><td class="num">${escapeHtml(money(item.monthly))}</td><td class="num">${escapeHtml(money(item.annual))}</td></tr>`,
        )
        .join('')}`;

/** Body of the offer letter. The print shell adds the Aetram header and footer. */
export function offerLetterBody(input: OfferLetterInput): string {
  const annexure = [
    lines('Monthly earnings', input.breakup.earnings, input.money),
    lines('Employer contributions', input.breakup.benefits, input.money),
    input.breakup.variable
      ? lines('Variable pay', [input.breakup.variable], input.money)
      : '',
  ].join('');

  return `<p class="muted" style="text-align:right">${escapeHtml(input.companyName)}<br>${escapeHtml(input.date)}<br>Ref: ${escapeHtml(input.code)}</p>
<p class="muted" style="font-size:11px;letter-spacing:.04em;text-transform:uppercase">Private &amp; confidential</p>
<p>Dear ${escapeHtml(input.greetingName)},</p>
<p>We are delighted to offer you the position of <strong>${escapeHtml(input.jobTitle)}</strong> in our ${escapeHtml(input.department)} team at ${escapeHtml(input.companyName)}, based in ${escapeHtml(input.location)}. You will report to ${escapeHtml(input.reportingTo)}, at grade ${escapeHtml(input.grade)}.</p>
<p>Your annual cost to company will be <strong>${escapeHtml(input.ctc)}</strong>, structured as set out in Annexure A. We look forward to welcoming you on <strong>${escapeHtml(input.joining)}</strong>.</p>
<p>${escapeHtml(input.expiry)} This offer is subject to satisfactory background verification and the terms of your employment agreement.</p>
<p>Warm regards,</p>
<p><strong>${escapeHtml(input.createdBy)}</strong><br><span class="muted">People Operations, ${escapeHtml(input.companyName)}</span></p>
<h2>Annexure A · Compensation structure</h2>
<table><thead><tr><th>Component</th><th class="num">Monthly</th><th class="num">Annual</th></tr></thead><tbody>${annexure}</tbody></table>`;
}
