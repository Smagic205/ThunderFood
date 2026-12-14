import { create } from 'zustand';
import type { ForbiddenNoticeItem } from '@thunderfood/types';

interface ForbiddenNoticeState {
  notice: ForbiddenNoticeItem | null;
  showForbidden: (message: string) => void;
  dismiss: () => void;
}

export const useForbiddenNoticeStore = create<ForbiddenNoticeState>((set, get) => ({
  notice: null,
  showForbidden: (message) => {
    const id = `${Date.now()}-${Math.random()}`;
    set({ notice: { id, message } });
    window.setTimeout(() => {
      if (get().notice?.id === id) set({ notice: null });
    }, 4000);
  },
  dismiss: () => set({ notice: null }),
}));
