import { MotionConfig } from 'motion/react';
import { useLayoutEffect, type ReactNode } from 'react';

import { PersonalisePanel } from '@/roles/hr-admin/shell/PersonalisePanel';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useResolvedTheme } from '@/hooks/ui/useResolvedTheme';
import { useLanguage } from '@/i18n/useTranslate';
import { useUiStore } from '@/stores/ui/ui.store';
import {
  ACCENT_TOKENS,
  CORNER_STYLES,
  TEXT_SIZES,
  accentTokens,
} from '@/utils/theme/personalisation';
import {
  LOOK_OVERRIDE_TOKENS,
  glassBlurForLook,
  isGlassLook,
  lookTokens,
} from '@/utils/theme/lookTemplates';

/**
 * Applies the user's light/dark preference and personal look. Client colours come from
 * applyBranding; personal overrides sit on the root element so they win over it.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useResolvedTheme();
  const lookTemplate = useUiStore((state) => state.lookTemplate);
  const customLook = useUiStore((state) => state.customLook);
  const accentColor = useUiStore((state) => state.accentColor);
  const textSize = useUiStore((state) => state.textSize);
  const cornerStyle = useUiStore((state) => state.cornerStyle);
  const reduceMotion = useUiStore((state) => state.reduceMotion);
  const personaliseOpen = useUiStore((state) => state.personaliseOpen);
  const setPersonaliseOpen = useUiStore((state) => state.setPersonaliseOpen);
  const language = useLanguage();

  useLayoutEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // Appearance (Light / Dark / System) always decides light vs dark, for every look template.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const dark = theme === 'dark';
    root.classList.toggle('dark', dark);
    root.style.colorScheme = dark ? 'dark' : 'light';
  }, [theme]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const glass = isGlassLook(lookTemplate);
    const skin = lookTokens(lookTemplate, customLook, theme);
    root.dataset.look = lookTemplate;
    if (glass) {
      root.style.setProperty('--glass-blur', glassBlurForLook(lookTemplate, customLook));
      for (const name of LOOK_OVERRIDE_TOKENS) {
        const value = skin?.[name];
        if (value) root.style.setProperty(`--${name}`, value);
        else root.style.removeProperty(`--${name}`);
      }
      return;
    }
    root.style.removeProperty('--glass-blur');
    for (const name of LOOK_OVERRIDE_TOKENS) root.style.removeProperty(`--${name}`);
    const tokens = accentTokens(accentColor, theme);
    for (const name of ACCENT_TOKENS) {
      if (tokens) root.style.setProperty(`--${name}`, tokens[name]);
      else root.style.removeProperty(`--${name}`);
    }
  }, [accentColor, customLook, lookTemplate, theme]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.style.fontSize = TEXT_SIZES.find((option) => option.value === textSize)?.scale ?? '';
    const radius = CORNER_STYLES.find((option) => option.value === cornerStyle)?.radius ?? '';
    if (radius) root.style.setProperty('--radius', radius);
    else root.style.removeProperty('--radius');
    root.toggleAttribute('data-reduce-motion', reduceMotion);
  }, [textSize, cornerStyle, reduceMotion]);

  return (
    <MotionConfig reducedMotion={reduceMotion ? 'always' : 'user'}>
      <TooltipProvider delayDuration={300}>
        {children}
        <PersonalisePanel open={personaliseOpen} onOpenChange={setPersonaliseOpen} />
      </TooltipProvider>
    </MotionConfig>
  );
}
