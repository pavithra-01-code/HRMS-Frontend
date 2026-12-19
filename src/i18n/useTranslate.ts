import { useCallback } from 'react';

import { useClientStore } from '@/stores/client/client.store';
import { useUiStore } from '@/stores/ui/ui.store';

import { translate, type TranslateVars } from './translate';

/** The display language: the user's pick from the header, else the company locale. */
export function useLanguage(): string {
  const language = useUiStore((state) => state.language);
  const clientLanguage = useClientStore((state) => state.config.locale.language);
  return language ?? clientLanguage;
}

/** `t("Sign out")` in the current display language. */
export function useT() {
  const language = useLanguage();
  return useCallback(
    (text: string, vars?: TranslateVars) => translate(text, language, vars),
    [language],
  );
}
