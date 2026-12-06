'use client';

import { create } from 'zustand';

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface UiStoreState {
  toasts: ToastItem[];
  mobileNavOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;
  pushToast: (input: { title: string; description?: string; tone?: ToastTone }) => string;
  dismissToast: (id: string) => void;
}

export const useUiStore = create<UiStoreState>((set) => ({
  toasts: [],
  mobileNavOpen: false,
  setMobileNavOpen: (open) => set({ mobileNavOpen: open }),
  pushToast: ({ title, description, tone = 'info' }) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-4), { id, title, description, tone }],
    }));

    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        }));
      }, 4500);
    }

    return id;
  },
  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));
