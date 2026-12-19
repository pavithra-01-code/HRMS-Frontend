import { fitTextWidth } from '@/utils/format/fitTextWidth';

/** Full width on phones; from `sm` up, sized to its longest option within a shared range. */
export const TOOLBAR_SELECT_CLASS = 'h-9 w-full sm:w-auto sm:max-w-64';

/** Keeps toolbar selects between 10rem and 16rem so a row of them reads evenly. */
export const toolbarSelectMinWidth = (texts: readonly string[]) =>
  `max(10rem, min(16rem, ${fitTextWidth(texts, '3.5rem')}))`;
