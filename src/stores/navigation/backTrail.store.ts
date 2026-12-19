import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { env } from '@/config/environment';
import { STORAGE_KEYS } from '@/constants/app.constants';
import { buildStorageKey } from '@/utils/storage/storage';

/** A page the user drilled down from. */
export interface BackEntry {
  /** Pathname and query, so filters survive the trip back. */
  path: string;
  /** The page's heading when the user left it. */
  title: string;
  /** Router history index of the page, so Back can step through browser history. */
  index?: number;
}

const MAX_DEPTH = 10;

interface BackTrailState {
  /** Parent pages, oldest first; the last one is where "Back" goes. */
  trail: BackEntry[];
  /** Pathname the trail belongs to; a different one on reload means the URL was typed. */
  current: string | null;
  push: (entry: BackEntry, current: string) => void;
  /** Drops `index` and everything after it. */
  truncate: (index: number, current: string) => void;
  setCurrent: (current: string) => void;
  reset: (current?: string) => void;
}

export const useBackTrailStore = create<BackTrailState>()(
  persist(
    (set) => ({
      trail: [],
      current: null,
      push: (entry, current) =>
        set((state) => ({ trail: [...state.trail, entry].slice(-MAX_DEPTH), current })),
      truncate: (index, current) =>
        set((state) => ({ trail: state.trail.slice(0, index), current })),
      setCurrent: (current) => set({ current }),
      reset: (current) => set({ trail: [], current: current ?? null }),
    }),
    {
      name: buildStorageKey(env.VITE_CLIENT_ID, STORAGE_KEYS.backTrail),
      storage: createJSONStorage(() => sessionStorage),
      partialize: ({ trail, current }) => ({ trail, current }),
    },
  ),
);
