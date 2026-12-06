'use client';
import { useTheme } from '@/components/theme-provider';
import { Select } from '@/components/ui/select';
import type { Accent, Density, Theme } from '@/theme/types';

export function ThemeControls() {
  const { theme, accent, density, setTheme, setAccent, setDensity } = useTheme();
  return (
    <>
      <Select
        label="Surface theme"
        value={theme}
        onValueChange={(value) => setTheme(value as Theme)}
        options={[
          { value: 'paper', label: 'Archival Paper (Light)' },
          { value: 'studio', label: 'Crisp Studio (Light)' },
          { value: 'dusk', label: 'Soft Dusk' },
        ]}
      />
      <Select
        label="Accent color"
        value={accent}
        onValueChange={(value) => setAccent(value as Accent)}
        options={[
          { value: 'indigo', label: 'Cinema Indigo' },
          { value: 'terracotta', label: 'Terracotta' },
          { value: 'sage', label: 'Forest Sage' },
        ]}
      />
      <Select
        label="Density"
        value={density}
        onValueChange={(value) => setDensity(value as Density)}
        options={[
          { value: 'comfortable', label: 'Comfortable' },
          { value: 'compact', label: 'Compact' },
        ]}
      />
    </>
  );
}
