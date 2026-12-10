import { create } from 'zustand';

export type ToastTone = 'info' | 'success' | 'error';

interface ToastState {
  visible: boolean;
  message: string;
  tone: ToastTone;
  showToast: (message: string, tone?: ToastTone) => void;
  hideToast: () => void;
}

let hideTimer: ReturnType<typeof setTimeout> | null = null;

export const useToastStore = create<ToastState>((set) => ({
  visible: false,
  message: '',
  tone: 'info',
  showToast: (message, tone = 'info') => {
    if (hideTimer) {
      clearTimeout(hideTimer);
    }
    set({ visible: true, message, tone });
    hideTimer = setTimeout(() => {
      set({ visible: false });
      hideTimer = null;
    }, 3200);
  },
  hideToast: () => {
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
    set({ visible: false });
  },
}));
