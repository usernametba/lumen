import { create } from 'zustand';
import { getMeta, setMeta } from '@/db/db';
import type { Theme } from '@/types';

interface UIState {
  theme: Theme;
  resolvedTheme: 'light' | 'dark';
  sidebarWidth: number;
  listWidth: number;
  sidebarCollapsed: boolean;

  paletteOpen: boolean;
  settingsOpen: boolean;
  historyOpen: boolean;
  shortcutsOpen: boolean;

  hydrate: () => Promise<void>;
  setTheme: (t: Theme) => void;
  toggleDark: () => void;
  setSidebarWidth: (w: number) => void;
  setListWidth: (w: number) => void;
  toggleSidebar: () => void;

  setPaletteOpen: (b: boolean) => void;
  setSettingsOpen: (b: boolean) => void;
  setHistoryOpen: (b: boolean) => void;
  setShortcutsOpen: (b: boolean) => void;
}

function resolveTheme(t: Theme): 'light' | 'dark' {
  if (t === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return t;
}

function applyTheme(resolved: 'light' | 'dark') {
  const root = document.documentElement;
  if (resolved === 'dark') root.classList.add('dark');
  else root.classList.remove('dark');
}

export const useUIStore = create<UIState>((set, get) => ({
  theme: 'system',
  resolvedTheme: 'dark',
  sidebarWidth: 240,
  listWidth: 320,
  sidebarCollapsed: false,
  paletteOpen: false,
  settingsOpen: false,
  historyOpen: false,
  shortcutsOpen: false,

  hydrate: async () => {
    const theme = await getMeta<Theme>('theme', 'system');
    const sidebarWidth = await getMeta<number>('sidebarWidth', 240);
    const listWidth = await getMeta<number>('listWidth', 320);
    const sidebarCollapsed = await getMeta<boolean>('sidebarCollapsed', false);
    const resolved = resolveTheme(theme);
    applyTheme(resolved);
    set({ theme, resolvedTheme: resolved, sidebarWidth, listWidth, sidebarCollapsed });

    // React to OS theme changes when on 'system'.
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', () => {
      if (get().theme === 'system') {
        const r = mq.matches ? 'dark' : 'light';
        applyTheme(r);
        set({ resolvedTheme: r });
      }
    });
  },

  setTheme: (t) => {
    const resolved = resolveTheme(t);
    applyTheme(resolved);
    set({ theme: t, resolvedTheme: resolved });
    setMeta('theme', t);
  },

  toggleDark: () => {
    const next: Theme = get().resolvedTheme === 'dark' ? 'light' : 'dark';
    get().setTheme(next);
  },

  setSidebarWidth: (w) => {
    set({ sidebarWidth: w });
    setMeta('sidebarWidth', w);
  },

  setListWidth: (w) => {
    set({ listWidth: w });
    setMeta('listWidth', w);
  },

  toggleSidebar: () => {
    const next = !get().sidebarCollapsed;
    set({ sidebarCollapsed: next });
    setMeta('sidebarCollapsed', next);
  },

  setPaletteOpen: (b) => set({ paletteOpen: b }),
  setSettingsOpen: (b) => set({ settingsOpen: b }),
  setHistoryOpen: (b) => set({ historyOpen: b }),
  setShortcutsOpen: (b) => set({ shortcutsOpen: b }),
}));
