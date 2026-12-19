import { create } from 'zustand';

import type { AddonRow } from './kit';

const TERMS: AddonRow[] = [];

const QUIZZES: AddonRow[] = [];

const TEMPLATES: AddonRow[] = [];

const INVITATIONS: AddonRow[] = [];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "13 Oct 2026", matching the seeded rows. */
function today() {
  const now = new Date();
  return `${String(now.getDate()).padStart(2, '0')} ${MONTHS[now.getMonth()] ?? ''} ${now.getFullYear()}`;
}

function prepend(
  rows: AddonRow[],
  draft: Record<string, string>,
  defaults: Record<string, string> = {},
): AddonRow[] {
  const date = today();
  return [
    { id: `row-${Date.now()}`, created: date, updated: date, ...defaults, ...draft },
    ...rows,
  ];
}

/** Shared lists so a full-page create form can add a row the list still shows. */
export const useOnboardLists = create<{
  terms: AddonRow[];
  quizzes: AddonRow[];
  templates: AddonRow[];
  invitations: AddonRow[];
  setTerms: (rows: AddonRow[]) => void;
  setQuizzes: (rows: AddonRow[]) => void;
  setTemplates: (rows: AddonRow[]) => void;
  setInvitations: (rows: AddonRow[]) => void;
  addTerms: (draft: Record<string, string>) => void;
  addQuiz: (draft: Record<string, string>) => void;
  addTemplate: (draft: Record<string, string>) => void;
  addInvitation: (draft: Record<string, string>) => void;
}>((set) => ({
  terms: TERMS,
  quizzes: QUIZZES,
  templates: TEMPLATES,
  invitations: INVITATIONS,
  setTerms: (terms) => set({ terms }),
  setQuizzes: (quizzes) => set({ quizzes }),
  setTemplates: (templates) => set({ templates }),
  setInvitations: (invitations) => set({ invitations }),
  addTerms: (draft) => set((state) => ({ terms: prepend(state.terms, draft) })),
  addQuiz: (draft) => set((state) => ({ quizzes: prepend(state.quizzes, draft) })),
  addTemplate: (draft) => set((state) => ({ templates: prepend(state.templates, draft) })),
  addInvitation: (draft) =>
    set((state) => ({
      invitations: prepend(state.invitations, draft, { stage: 'Not started' }),
    })),
}));
