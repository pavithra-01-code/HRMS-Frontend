/** Room kept beside a control on the narrowest screens (page and card padding). */
const SCREEN_GUTTER = '6rem';

/**
 * A CSS `min-width` wide enough to show `text` in the element's own font, plus `chrome` for
 * padding and icons. Capped by the viewport rather than `100%`, because percentage minimums are
 * ignored when a parent sizes itself to its content and the control would then spill out.
 */
export function fitTextWidth(texts: readonly string[], chrome: string): string {
  const longest = Math.max(0, ...texts.map((text) => text.length));
  return `min(calc(100vw - ${SCREEN_GUTTER}), calc(${longest}ch + ${chrome}))`;
}
