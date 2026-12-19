import { useState } from 'react';

import type { StatusTone } from '@/components/common/StatusBadge';
import type { DemoPerson } from '@/roles/common/demoPayslip';

import type { AddonRow } from './kit';

/** Rows a page owns so its row actions can change them. */
export function usePayRows(initial: readonly AddonRow[]) {
  const [rows, setRows] = useState<AddonRow[]>(() => initial.map((row) => ({ ...row })));
  const patch = (id: string, changes: Record<string, string>) =>
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...changes } : row)));
  return { rows, setRows, patch };
}

/** Today as YYYY-MM-DD, for dates a row action stamps. */
export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Whole days from today to the date; negative when it has passed. */
export function daysUntil(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  const today = new Date(todayIso());
  return Math.round((date.getTime() - today.getTime()) / 86_400_000);
}

export interface PayPerson {
  name: string;
  code: string;
  department: string;
  designation: string;
  joined: string;
  location: string;
}

export const PAY_PEOPLE: readonly PayPerson[] = [];

export const PAY_DEPARTMENTS = [
  'Engineering',
  'Finance',
  'Sales',
  'Marketing',
  'Product',
  'People Ops',
] as const;

export const PAY_PEOPLE_NAMES = PAY_PEOPLE.map((person) => person.name);

export function payPerson(name: string): PayPerson | undefined {
  return PAY_PEOPLE.find((person) => person.name === name);
}

/** "AET-1030 · Engineering" for a known employee, else nothing. */
export function personDetail(name: string): string | undefined {
  const person = payPerson(name);
  return person && `${person.code} · ${person.department}`;
}

/** Statutory details for a printable payslip; demo values derived from the code. */
export function demoPersonOf(name: string): DemoPerson {
  const person = payPerson(name) ?? {
    name,
    code: 'AET-0000',
    department: '—',
    designation: '—',
    joined: '—',
    location: 'Chennai',
  };
  const digits = person.code.replace(/\D/g, '').padStart(4, '0');
  return {
    ...person,
    pan: `ABCPK${digits}L`,
    uan: `10123456${digits}`,
    pfNumber: `TN/MAS/0045821/000/${digits}`,
    bank: 'HDFC Bank',
    account: `XXXXXX${digits}`,
  };
}

/** A number from text such as "₹1,20,000" or "40%"; 0 when there is none. */
export function num(value: string | undefined): number {
  const parsed = Number((value ?? '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
}

/** "₹1,20,000" in the Indian grouping. */
export function rupees(value: number): string {
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

/** "₹18.4 L" or "₹1.84 Cr" for headline figures. */
export function rupeesShort(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '−' : '';
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(1)} L`;
  return `${sign}₹${Math.round(abs).toLocaleString('en-IN')}`;
}

/** Share of `part` in `whole` as 0–100; 0 when the whole is empty. */
export function percentOf(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

/** "Oct 2026" style period, or the text unchanged. */
export function formatDay(value: string | undefined): string {
  if (!value || value === '—') return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function optionsOf(values: readonly string[]) {
  return values.map((value) => ({ value, label: value }));
}

export const PAY_STATUS_TONES: Record<string, StatusTone> = {
  Draft: 'neutral',
  Processing: 'info',
  'Inputs open': 'info',
  'In review': 'warning',
  Pending: 'warning',
  'Pending review': 'warning',
  Approved: 'success',
  Paid: 'success',
  Released: 'success',
  Held: 'warning',
  Rejected: 'danger',
  Ready: 'success',
  Generating: 'info',
  Scheduled: 'info',
  Active: 'success',
  Inactive: 'neutral',
  Recovering: 'info',
  Closed: 'neutral',
  Verified: 'success',
  Open: 'warning',
  Flagged: 'danger',
};
