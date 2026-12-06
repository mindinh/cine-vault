'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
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

export function ThemeProvider({
  children,
  defaultTheme = 'warm',
  defaultAccent = 'blue',
  defaultDensity = 'comfortable',
}: {
  children: ReactNode;
  defaultTheme?: Theme;
  defaultAccent?: Accent;
  defaultDensity?: Density;
}) {
  const [theme, setTheme] = useState(defaultTheme);
  const [accent, setAccent] = useState(defaultAccent);
  const [density, setDensity] = useState(defaultDensity);
  const [portalContainer, setPortalContainer] = useState<HTMLDivElement | null>(null);
  const value = useMemo(
    () => ({ theme, accent, density, setTheme, setAccent, setDensity, portalContainer }),
    [theme, accent, density, portalContainer],
  );
  return (
    <ThemeContext.Provider value={value}>
      <div
        className="cv-theme min-h-screen bg-canvas text-foreground font-sans"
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
