import type { FC } from 'react';

import { employeeLoanStatusLabel } from '../utils/employeeLoanStatus';

interface LoanStatusBadgeProps {
  status: string;
  /** When true, shows employee-friendly labels (Approved – Pending Disbursement, etc.). */
  employeeView?: boolean;
}

export const LoanStatusBadge: FC<LoanStatusBadgeProps> = ({ status, employeeView = false }) => {
  const label = employeeView ? employeeLoanStatusLabel(status) : status;
  const normalized = (label || status || '').toLowerCase().trim();

  let className = 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200';

  if (
    normalized === 'active' ||
    normalized === 'active loan' ||
    normalized.includes('approved') ||
    normalized === 'balanced' ||
    normalized === 'disbursed'
  ) {
    className = 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300';
  } else if (normalized === 'inactive' || normalized === 'closed') {
    className = 'bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-400';
  } else if (normalized === 'draft') {
    className = 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300';
  } else if (normalized.includes('reject') || normalized === 'unbalanced' || normalized === 'cancelled') {
    className = 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300';
  } else if (
    normalized.includes('review') ||
    normalized.includes('awaiting') ||
    normalized.includes('submitted') ||
    normalized.includes('under approval') ||
    normalized.includes('action required') ||
    normalized.includes('processing')
  ) {
    className = 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300';
  } else if (normalized.includes('repaid')) {
    className = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300';
  }

  return (
    <span className={`inline-flex items-center justify-center rounded-md px-2.5 py-0.5 text-xs font-semibold ${className}`}>
      {label}
    </span>
  );
};

interface LoanTypeBadgeProps {
  loanType: string;
}

export const LoanTypeBadge: FC<LoanTypeBadgeProps> = ({ loanType }) => {
  const normalized = (loanType || '').toLowerCase().trim();

  let className = 'bg-muted text-foreground border border-border';
  let label = loanType;

  if (normalized.includes('personal')) {
    className = 'bg-primary/15 text-primary border border-primary/30';
    label = 'Personal Loan';
  } else if (normalized.includes('salary') || normalized.includes('advance')) {
    className = 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30';
    label = 'Salary Advance';
  } else if (normalized.includes('medical')) {
    className = 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30';
    label = 'Medical Loan';
  } else if (normalized.includes('education')) {
    className = 'bg-primary/15 text-primary border border-primary/30';
    label = 'Education Loan';
  } else if (normalized.includes('relocation')) {
    className = 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30';
    label = 'Relocation Loan';
  } else if (normalized.includes('vehicle')) {
    className = 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30';
    label = 'Vehicle Loan';
  } else if (normalized.includes('emergency')) {
    className = 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30';
    label = 'Emergency Loan';
  } else if (normalized.includes('other')) {
    className = 'bg-muted text-muted-foreground border border-border';
    label = 'Other';
  }

  return (
    <span className={`inline-flex items-center justify-center rounded-md px-2.5 py-0.5 text-xs font-semibold ${className}`}>
      {label}
    </span>
  );
};
