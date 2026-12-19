import {
  ArrowRightLeft,
  BadgeCheck,
  BriefcaseBusiness,
  ChevronRight,
  FileSignature,
  FileText,
  LogOut,
  ShieldAlert,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router';

import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES, type AccentTone } from '@/components/common/tones';
import { LETTER_TEMPLATES } from '@/modules/documents/letters/letterTemplates';
import { cn } from '@/utils/cn';

interface LetterMeta {
  icon: LucideIcon;
  tone: AccentTone;
  category: string;
  description: string;
}

const LETTER_META: Record<string, LetterMeta> = {
  offer: {
    icon: BriefcaseBusiness,
    tone: 'primary',
    category: 'Hiring',
    description: 'Role, joining date and CTC with a compensation annexure.',
  },
  appointment: {
    icon: FileSignature,
    tone: 'primary',
    category: 'Hiring',
    description: 'Formal appointment on the joining date, with reporting line.',
  },
  confirmation: {
    icon: BadgeCheck,
    tone: 'success',
    category: 'Employment',
    description: 'Confirms employment once probation is complete.',
  },
  promotion: {
    icon: TrendingUp,
    tone: 'success',
    category: 'Employment',
    description: 'Moves an employee to a new designation from a set date.',
  },
  transfer: {
    icon: ArrowRightLeft,
    tone: 'info',
    category: 'Employment',
    description: 'New department and location, effective from a set date.',
  },
  'salary-revision': {
    icon: Wallet,
    tone: 'violet',
    category: 'Pay',
    description: 'Current and revised salary with a revision summary page.',
  },
  increment: {
    icon: Wallet,
    tone: 'violet',
    category: 'Pay',
    description: 'Annual increment from the current to the revised salary.',
  },
  warning: {
    icon: ShieldAlert,
    tone: 'danger',
    category: 'Conduct',
    description: 'Records a formal warning with the subject and details.',
  },
  experience: {
    icon: FileText,
    tone: 'warning',
    category: 'Exit',
    description: 'Certifies tenure and role, with employment particulars.',
  },
  relieving: {
    icon: LogOut,
    tone: 'warning',
    category: 'Exit',
    description: 'Relieves the employee from duty at the last working day.',
  },
};

const FALLBACK: LetterMeta = {
  icon: FileText,
  tone: 'primary',
  category: 'Letter',
  description: 'Fill in the details and preview the letter before sending.',
};

/** Every HR letter as a card; each opens its editor. */
export function LetterTemplateCards() {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {LETTER_TEMPLATES.map((template) => {
        const meta = LETTER_META[template.id] ?? FALLBACK;
        const Icon = meta.icon;
        const pages = template.pages({}).length;
        return (
          <li key={template.id}>
            <Link
              to={template.path}
              className="group flex h-full flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs transition-[border-color,box-shadow] hover:border-primary/40 hover:shadow-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    'flex size-10 shrink-0 items-center justify-center rounded-lg',
                    TONE_STYLES[meta.tone].soft,
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-sm font-semibold">{template.name}</p>
                  <p className="line-clamp-2 min-h-8 text-xs text-muted-foreground">
                    {meta.description}
                  </p>
                </div>
                <ChevronRight
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                  aria-hidden
                />
              </div>
              <div className="mt-auto flex items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
                <StatusBadge label={meta.category} tone={meta.tone} dot={false} />
                <span className="tabular-nums">
                  {pages} {pages === 1 ? 'page' : 'pages'} · {template.fields.length} fields
                </span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
