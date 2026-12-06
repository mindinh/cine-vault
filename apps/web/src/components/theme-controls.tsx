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
          { value: 'warm', label: 'Warm cream' },
          { value: 'neutral', label: 'Neutral' },
        ]}
      />
      <Select
        label="Accent color"
        value={accent}
        onValueChange={(value) => setAccent(value as Accent)}
        options={[
          { value: 'blue', label: 'Baby blue' },
          { value: 'sage', label: 'Sage' },
          { value: 'plum', label: 'Plum' },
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
