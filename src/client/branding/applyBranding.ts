import type { BrandingConfig } from '@/types/client/client.types';

import { THEME_PRESETS, type ThemeTokens } from '../themes';

const STYLE_ELEMENT_ID = 'client-theme';

function declarations(tokens: Record<string, string | undefined>): string {
  return Object.entries(tokens)
    .filter((entry): entry is [string, string] => Boolean(entry[1]))
    .map(([name, value]) => `--${name}: ${value};`)
    .join(' ');
}

/** Builds the CSS that overrides the default tokens in src/index.css for this client. */
export function buildThemeCss(branding: BrandingConfig): string {
  const preset = THEME_PRESETS[branding.theme];
  const light: ThemeTokens = { ...preset.light, ...branding.colors?.light };
  const dark: ThemeTokens = { ...preset.dark, ...branding.colors?.dark };
  const fontFamily = branding.typography?.fontFamily ?? preset.fontFamily;
  const headingFontFamily = branding.typography?.headingFontFamily ?? preset.headingFontFamily;

  const root = declarations({
    ...light,
    radius: branding.radius ?? preset.radius,
    'app-font-sans': fontFamily,
    'app-font-heading': headingFontFamily ?? fontFamily,
  });

  return `:root { ${root} }\n.dark { ${declarations(dark)} }`;
}

/** Applies client branding to the document: theme tokens, title and favicon. */
export function applyBranding(branding: BrandingConfig, doc: Document = document): void {
  let style = doc.getElementById(STYLE_ELEMENT_ID);
  if (!style) {
    style = doc.createElement('style');
    style.id = STYLE_ELEMENT_ID;
    doc.head.appendChild(style);
  }
  style.textContent = buildThemeCss(branding);

  doc.title = branding.productName;

  if (branding.favicon) {
    let icon = doc.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!icon) {
      icon = doc.createElement('link');
      icon.rel = 'icon';
      doc.head.appendChild(icon);
    }
    icon.href = branding.favicon;
  }
}
