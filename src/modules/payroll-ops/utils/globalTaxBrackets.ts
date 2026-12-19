export type BracketDraft = {
  sortOrder: number;
  fromInclusive: number;
  toInclusive?: number | null;
  ratePercent: number;
};

/** Mirrors backend GlobalTaxBracketIntegrity for client-side validation messages. */
export function validateTaxBrackets(brackets: BracketDraft[]): string[] {
  const errors: string[] = [];
  if (brackets.length === 0) {
    errors.push('At least one bracket is required.');
    return errors;
  }

  const ordered = [...brackets].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.fromInclusive - b.fromInclusive,
  );

  for (let i = 0; i < ordered.length; i += 1) {
    const row = ordered[i]!;
    if (row.ratePercent < 0 || row.ratePercent > 100) {
      errors.push(`Bracket #${row.sortOrder}: rate must be between 0 and 100.`);
    }
    if (row.toInclusive != null && row.toInclusive < row.fromInclusive) {
      errors.push(`Bracket #${row.sortOrder}: To must be >= From.`);
    }
    if (i === 0) continue;
    const prev = ordered[i - 1]!;
    if (prev.toInclusive == null) {
      errors.push(`Bracket #${prev.sortOrder}: open-ended To cannot be followed by another bracket.`);
      continue;
    }
    if (row.fromInclusive < prev.toInclusive) {
      errors.push(`Bracket #${row.sortOrder} overlaps bracket #${prev.sortOrder}.`);
    }
  }

  return errors;
}

export function blankBracket(sortOrder: number): BracketDraft {
  return { sortOrder, fromInclusive: 0, toInclusive: null, ratePercent: 0 };
}
