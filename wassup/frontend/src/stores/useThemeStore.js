import { create } from 'zustand';

const STORAGE_KEY = 'wassup_theme';

const safeStorage = {
  get(key) {
    try {
      return typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function'
        ? window.localStorage.getItem(key)
        : null;
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  },
};

const getInitialTheme = () => {
  if (typeof window === 'undefined') return 'light';
  const stored = safeStorage.get(STORAGE_KEY);
  if (stored === 'dark' || stored === 'light') return stored;
  return window.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light';
};

export const applyThemeClass = (theme) => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
};

export const useThemeStore = create((set) => {
  const initial = getInitialTheme();
  applyThemeClass(initial);

  return {
    theme: initial,
    setTheme: (theme) => {
      applyThemeClass(theme);
      safeStorage.set(STORAGE_KEY, theme);
      set({ theme });
    },
    toggleTheme: () =>
      set((state) => {
        const next = state.theme === 'dark' ? 'light' : 'dark';
        applyThemeClass(next);
        safeStorage.set(STORAGE_KEY, next);
        return { theme: next };
      }),
  };
});
