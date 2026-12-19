/** True only for a real stored photo — not a generated or mock face. */
export function isRealPhotoUrl(src?: string | null): src is string {
  const value = src?.trim() ?? '';
  if (!value) return false;
  return !/mock\/avatars|placeholder|pravatar|ui-avatars|dummyimage/i.test(value);
}
