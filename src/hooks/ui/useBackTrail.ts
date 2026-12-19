import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router';

import { type BackEntry, useBackTrailStore } from '@/stores/navigation/backTrail.store';

/** How the click that led to a navigation relates to the page. */
type Origin = 'root' | 'content' | 'sibling';

/** Main sidebar menu and the screen search: each starts a fresh trail. */
const ROOT_SELECTOR = '[role="navigation"][aria-label="Main"], [cmdk-root]';
/** Tabs swap views of the same page, so they keep the trail as it is. */
const SIBLING_SELECTOR = '[role="tablist"]';
/** Navigations this long after the click (e.g. after a save) still count as caused by it. */
const PENDING_MS = 10_000;

export const pathnameOf = (path: string) => path.split(/[?#]/)[0] ?? path;

function originOf(target: EventTarget | null): Origin {
  if (!(target instanceof Element)) return 'root';
  if (target.closest(ROOT_SELECTOR)) return 'root';
  if (target.closest(SIBLING_SELECTOR)) return 'sibling';
  return 'content';
}

/** React Router keeps its position in browser history on `history.state.idx`. */
export function historyIndex(): number | undefined {
  const state: unknown = window.history.state;
  return state && typeof state === 'object' && 'idx' in state && typeof state.idx === 'number'
    ? state.idx
    : undefined;
}

function currentPage(): BackEntry {
  return {
    path: `${window.location.pathname}${window.location.search}`,
    title: document.querySelector('#main-content h1')?.textContent?.trim() ?? '',
    index: historyIndex(),
  };
}

/**
 * Keeps the trail of parent pages. Buttons, links, row actions and menus inside a page push the
 * page they were on; the sidebar and screen search start over; going to a page already on the
 * trail (Back, the browser back button or a "Cancel" link) returns to that level.
 */
export function useTrackBackTrail() {
  const { pathname } = useLocation();
  const type = useNavigationType();
  const pending = useRef<{ origin: Origin; from: BackEntry; at: number } | null>(null);
  const previous = useRef<string | null>(null);

  useEffect(() => {
    const record = (event: Event) => {
      pending.current = { origin: originOf(event.target), from: currentPage(), at: Date.now() };
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Enter') record(event);
    };
    document.addEventListener('click', record, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('click', record, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, []);

  useEffect(() => {
    const store = useBackTrailStore.getState();
    const before = previous.current;
    previous.current = pathname;
    const cause =
      pending.current && Date.now() - pending.current.at < PENDING_MS ? pending.current : null;
    pending.current = null;

    if (before === null) {
      if (store.current !== pathname) store.reset(pathname);
      return;
    }
    if (before === pathname) return;

    const index = store.trail.findLastIndex((entry) => pathnameOf(entry.path) === pathname);
    if (index >= 0) {
      store.truncate(index, pathname);
    } else if (type === 'REPLACE' || (type === 'PUSH' && cause?.origin === 'sibling')) {
      store.setCurrent(pathname);
    } else if (
      type === 'PUSH' &&
      cause?.origin === 'content' &&
      pathnameOf(cause.from.path) === before
    ) {
      store.push(cause.from, pathname);
    } else {
      store.reset(pathname);
    }
  }, [pathname, type]);
}
