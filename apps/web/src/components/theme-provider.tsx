'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import type { Accent, Density, Theme } from '@/theme/types';

interface ThemeContextValue {
  theme: Theme;
  accent: Accent;
  density: Density;
  setTheme: (value: Theme) => void;
  setAccent: (value: Accent) => void;
  setDensity: (value: Density) => void;
  portalContainer: HTMLDivElement | null;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEYS = {
  theme: 'cv-theme',
  accent: 'cv-accent',
  density: 'cv-density',
} as const;

const THEME_CHANGE_EVENT = 'cv-theme-change';

function subscribeThemeStore(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(THEME_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(THEME_CHANGE_EVENT, callback);
  };
}

function readStoredValue<T extends string>(key: string, valid: readonly T[], fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw && (valid as readonly string[]).includes(raw)) {
      return raw as T;
    }
  } catch {
    // Ignore storage access errors in restricted environments.
  }
  return fallback;
}

export function ThemeProvider({
  children,
  defaultTheme = 'paper',
  defaultAccent = 'indigo',
  defaultDensity = 'comfortable',
}: {
  children: ReactNode;
  defaultTheme?: Theme;
  defaultAccent?: Accent;
  defaultDensity?: Density;
}) {
  const [portalContainer, setPortalContainer] = useState<HTMLDivElement | null>(null);

  const theme = useSyncExternalStore(
    subscribeThemeStore,
    () => readStoredValue(STORAGE_KEYS.theme, ['paper', 'studio', 'dusk'] as const, defaultTheme),
    () => defaultTheme,
  );
  const accent = useSyncExternalStore(
    subscribeThemeStore,
    () =>
      readStoredValue(
        STORAGE_KEYS.accent,
        ['indigo', 'terracotta', 'sage'] as const,
        defaultAccent,
      ),
    () => defaultAccent,
  );
  const density = useSyncExternalStore(
    subscribeThemeStore,
    () =>
      readStoredValue(STORAGE_KEYS.density, ['comfortable', 'compact'] as const, defaultDensity),
    () => defaultDensity,
  );

  const writePreference = useCallback((key: string, value: string) => {
    try {
      window.localStorage.setItem(key, value);
      window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
    } catch {
      // Ignore
    }
  }, []);

  const setTheme = useCallback(
    (value: Theme) => writePreference(STORAGE_KEYS.theme, value),
    [writePreference],
  );
  const setAccent = useCallback(
    (value: Accent) => writePreference(STORAGE_KEYS.accent, value),
    [writePreference],
  );
  const setDensity = useCallback(
    (value: Density) => writePreference(STORAGE_KEYS.density, value),
    [writePreference],
  );

  const value = useMemo(
    () => ({ theme, accent, density, setTheme, setAccent, setDensity, portalContainer }),
    [theme, accent, density, setTheme, setAccent, setDensity, portalContainer],
  );

  return (
    <ThemeContext.Provider value={value}>
      <div
        className="cv-theme min-h-screen bg-canvas font-sans text-foreground antialiased"
        data-theme={theme}
        data-accent={accent}
        data-density={density}
      >
        {children}
        <div ref={setPortalContainer} data-portal-root="" />
      </div>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('Wrap interactive CineVault components in ThemeProvider.');
  return context;
}
