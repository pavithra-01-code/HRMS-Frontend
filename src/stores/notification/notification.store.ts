import { create } from 'zustand';

export type SocketStatus = 'disconnected' | 'connecting' | 'connected';

interface NotificationState {
  panelOpen: boolean;
  socketStatus: SocketStatus;
  setPanelOpen: (open: boolean) => void;
  setSocketStatus: (status: SocketStatus) => void;
  reset: () => void;
}

const initialState = { panelOpen: false, socketStatus: 'disconnected' as SocketStatus };

/** Notification UI state. The notifications themselves are server state (TanStack Query). */
export const useNotificationStore = create<NotificationState>()((set) => ({
  ...initialState,
  setPanelOpen: (panelOpen) => set({ panelOpen }),
  setSocketStatus: (socketStatus) => set({ socketStatus }),
  reset: () => set(initialState),
}));
