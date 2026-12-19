export function formatFullName(...parts: Array<string | null | undefined>): string {
  return parts
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ');
}

/** First letter of the first name and last name, like Zoho (Priya Shah → PS). */
export function getInitials(fullName: string, maxLetters = 2): string {
  const words = fullName.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const first = words[0]!.charAt(0);
  if (maxLetters <= 1 || words.length === 1) return first.toUpperCase();
  const last = words[words.length - 1]!.charAt(0);
  return `${first}${last}`.toUpperCase();
}
