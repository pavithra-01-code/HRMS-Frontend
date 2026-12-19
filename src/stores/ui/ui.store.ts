import type { VisibilityState } from '@tanstack/react-table';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { env } from '@/config/environment';
import { STORAGE_KEYS } from '@/constants/app.constants';
import { buildStorageKey } from '@/utils/storage/storage';
import type { AccentColor, CornerStyle, TextSize } from '@/utils/theme/personalisation';
import {
  DEFAULT_CUSTOM_LOOK,
  type CustomLook,
  type LookTemplate,
} from '@/utils/theme/lookTemplates';

export type ThemeMode = 'light' | 'dark' | 'system';

export const TABLE_VIEWS = ['table', 'grid'] as const;
export type TableView = (typeof TABLE_VIEWS)[number];

export const AVAILABILITY_STATUSES = ['available', 'busy', 'away'] as const;
export type AvailabilityStatus = (typeof AVAILABILITY_STATUSES)[number];

export interface NotificationPrefs {
  inApp: boolean;
  email: boolean;
  leave: boolean;
  attendance: boolean;
  payroll: boolean;
  approvals: boolean;
  system: boolean;
}

interface UiState {
  sidebarOpen: boolean;
  themeMode: ThemeMode;
  /** Visual skin: company look, glass + gold templates, or a custom mix. */
  lookTemplate: LookTemplate;
  customLook: CustomLook;
  /** Personalise drawer. Session only. */
  personaliseOpen: boolean;
  /** Personal accent colour. "brand" keeps the company colour. */
  accentColor: AccentColor;
  textSize: TextSize;
  cornerStyle: CornerStyle;
  /** Turns off page and component animation regardless of the device setting. */
  reduceMotion: boolean;
  /** How data tables lay out their rows, chosen once for every table. */
  tableView: TableView;
  /** User column-visibility preferences per table key, e.g. "employee.list". */
  columnVisibility: Record<string, VisibilityState>;
  /** Dashboard widget keys the user turned off with "Manage cards". */
  hiddenDashboardWidgets: string[];
  /** Display language override. Null follows the client locale. */
  language: string | null;
  /** Work location the HR Admin is viewing. Null follows the company default. */
  workLocationId: string | null;
  /** Company picked in the sidebar switcher. Null is the first company. */
  companyId: string | null;
  /** Device-local availability shown in the profile dock (not org presence). */
  availabilityStatus: AvailabilityStatus;
  /** Device-local in-app notification preferences. */
  notificationPrefs: NotificationPrefs;
  setSidebarOpen: (open: boolean) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setLookTemplate: (look: LookTemplate) => void;
  setCustomLook: (look: Partial<CustomLook>) => void;
  setPersonaliseOpen: (open: boolean) => void;
  setAccentColor: (accent: AccentColor) => void;
  setTextSize: (size: TextSize) => void;
  setCornerStyle: (style: CornerStyle) => void;
  setReduceMotion: (reduce: boolean) => void;
  /** Restores theme, colour, text, corners, motion, sidebar and list layout. */
  resetPersonalisation: () => void;
  setLanguage: (language: string | null) => void;
  setWorkLocationId: (workLocationId: string | null) => void;
  setCompanyId: (companyId: string) => void;
  setTableView: (view: TableView) => void;
  setColumnVisibility: (tableKey: string, visibility: VisibilityState) => void;
  setDashboardWidgetHidden: (widgetKey: string, hidden: boolean) => void;
  setAvailabilityStatus: (status: AvailabilityStatus) => void;
  setNotificationPrefs: (prefs: Partial<NotificationPrefs>) => void;
  reset: () => void;
}

const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  inApp: true,
  email: true,
  leave: true,
  attendance: true,
  payroll: true,
  approvals: true,
  system: true,
};

const initialState = {
  sidebarOpen: true,
  /** Default look: dark charcoal canvas with gold accents (dark-glass-gold). */
  themeMode: 'dark' as ThemeMode,
  lookTemplate: 'dark-glass-gold' as LookTemplate,
  customLook: DEFAULT_CUSTOM_LOOK,
  personaliseOpen: false,
  accentColor: 'brand' as AccentColor,
  textSize: 'md' as TextSize,
  cornerStyle: 'brand' as CornerStyle,
  reduceMotion: false,
  tableView: 'grid' as TableView,
  columnVisibility: {},
  hiddenDashboardWidgets: [] as string[],
  language: null as string | null,
  workLocationId: null as string | null,
  companyId: null as string | null,
  availabilityStatus: 'available' as AvailabilityStatus,
  notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
};

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      ...initialState,
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      setThemeMode: (themeMode) => set({ themeMode }),
      setLookTemplate: (lookTemplate) => set({ lookTemplate }),
      setCustomLook: (look) =>
        set((state) => ({ customLook: { ...state.customLook, ...look } })),
      setPersonaliseOpen: (personaliseOpen) => set({ personaliseOpen }),
      setAccentColor: (accentColor) => set({ accentColor }),
      setTextSize: (textSize) => set({ textSize }),
      setCornerStyle: (cornerStyle) => set({ cornerStyle }),
      setReduceMotion: (reduceMotion) => set({ reduceMotion }),
      resetPersonalisation: () =>
        set({
          themeMode: initialState.themeMode,
          lookTemplate: initialState.lookTemplate,
          customLook: initialState.customLook,
          accentColor: initialState.accentColor,
          textSize: initialState.textSize,
          cornerStyle: initialState.cornerStyle,
          reduceMotion: initialState.reduceMotion,
          sidebarOpen: initialState.sidebarOpen,
          tableView: initialState.tableView,
        }),
      setLanguage: (language) => set({ language }),
      setWorkLocationId: (workLocationId) => set({ workLocationId }),
      setCompanyId: (companyId) => set({ companyId }),
      setTableView: (tableView) => set({ tableView }),
      setColumnVisibility: (tableKey, visibility) =>
        set((state) => ({
          columnVisibility: { ...state.columnVisibility, [tableKey]: visibility },
        })),
      setDashboardWidgetHidden: (widgetKey, hidden) =>
        set((state) => ({
          hiddenDashboardWidgets: hidden
            ? [...new Set([...state.hiddenDashboardWidgets, widgetKey])]
            : state.hiddenDashboardWidgets.filter((key) => key !== widgetKey),
        })),
      setAvailabilityStatus: (availabilityStatus) => set({ availabilityStatus }),
      setNotificationPrefs: (prefs) =>
        set((state) => ({
          notificationPrefs: { ...state.notificationPrefs, ...prefs },
        })),
      reset: () => set(initialState),
    }),
    {
      name: buildStorageKey(env.VITE_CLIENT_ID, STORAGE_KEYS.ui),
      storage: createJSONStorage(() => localStorage),
      // v2: the product look became light, so everyone starts on the light theme once.
      // v3: dashboard cards hidden during a reverted redesign come back once.
      // v4: lists open on the grid; the table is the next layout switch.
      // v5: glass + gold look templates.
      // v6: profile-dock availability + notification prefs.
      // v7: dark-glass-gold is now the default look for all users.
      version: 7,
      migrate: (persisted, version) => ({
        ...(persisted as Partial<UiState>),
        ...(version < 2 && { themeMode: 'light' as ThemeMode }),
        ...(version < 3 && { hiddenDashboardWidgets: [] }),
        ...(version < 4 && { tableView: 'grid' as TableView }),
        ...(version < 5 && {
          lookTemplate: 'company' as LookTemplate,
          customLook: DEFAULT_CUSTOM_LOOK,
        }),
        ...(version < 6 && {
          availabilityStatus: 'available' as AvailabilityStatus,
          notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
        }),
        ...(version < 7 && {
          lookTemplate: 'dark-glass-gold' as LookTemplate,
          themeMode: 'dark' as ThemeMode,
        }),
      }),
      partialize: ({
        sidebarOpen,
        themeMode,
        lookTemplate,
        customLook,
        accentColor,
        textSize,
        cornerStyle,
        reduceMotion,
        tableView,
        columnVisibility,
        hiddenDashboardWidgets,
        language,
        workLocationId,
        companyId,
        availabilityStatus,
        notificationPrefs,
      }) => ({
        sidebarOpen,
        themeMode,
        lookTemplate,
        customLook,
        accentColor,
        textSize,
        cornerStyle,
        reduceMotion,
        tableView,
        columnVisibility,
        hiddenDashboardWidgets,
        language,
        workLocationId,
        companyId,
        availabilityStatus,
        notificationPrefs,
      }),
    },
  ),
);
