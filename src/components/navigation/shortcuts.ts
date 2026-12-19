export const IS_MAC =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent);

/** Label for a Ctrl/⌘ shortcut on the current platform, e.g. "Ctrl B" or "⌘B". */
export const modKey = (key: string) => (IS_MAC ? `⌘${key}` : `Ctrl ${key}`);
