import { useCallback, useEffect, useSyncExternalStore } from 'react';

const subscribe = (onChange: () => void) => {
  document.addEventListener('fullscreenchange', onChange);
  return () => document.removeEventListener('fullscreenchange', onChange);
};
const isFullscreen = () => document.fullscreenElement !== null;
const serverSnapshot = () => false;

export const FULLSCREEN_SHORTCUT_KEY = 's';

/** Browser full screen for the whole app; the browser also exits it on Esc. */
export function useFullscreen() {
  const active = useSyncExternalStore(subscribe, isFullscreen, serverSnapshot);

  const toggle = useCallback(() => {
    const request = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();
    // Browsers refuse without a user gesture or inside some iframes; nothing to recover.
    request.catch(() => undefined);
  }, []);

  return { active, supported: document.fullscreenEnabled, toggle };
}

/** Ctrl/⌘ S toggles full screen while the component that calls this is mounted. */
export function useFullscreenShortcut() {
  const { supported, toggle } = useFullscreen();

  useEffect(() => {
    if (!supported) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() === FULLSCREEN_SHORTCUT_KEY &&
        (event.metaKey || event.ctrlKey) &&
        !event.shiftKey &&
        !event.altKey
      ) {
        event.preventDefault();
        toggle();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [supported, toggle]);
}
