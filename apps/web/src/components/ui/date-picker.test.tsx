import { useState } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/components/theme-provider';
import { DatePicker } from './date-picker';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function Example({ min, max }: { min?: string; max?: string }) {
  const [value, setValue] = useState('2026-11-30');
  return (
    <ThemeProvider defaultAccent="sage">
      <DatePicker
        label="Purchase date"
        name="purchaseDate"
        value={value}
        onValueChange={setValue}
        min={min}
        max={max}
      />
      <output aria-label="Selected date">{value || 'empty'}</output>
    </ThemeProvider>
  );
}

describe('custom date picker', () => {
  it('opens a themed calendar and selects a date across a month boundary', async () => {
    render(<Example />);
    await userEvent.click(screen.getByRole('button', { name: /Purchase date/ }));
    const calendar = screen.getByRole('dialog', { name: 'Purchase date calendar' });
    expect(calendar.closest('[data-accent]')).toHaveAttribute('data-accent', 'sage');
    await userEvent.click(screen.getByRole('button', { name: /next month/i }));
    await userEvent.click(screen.getByRole('button', { name: /December 15/ }));
    expect(screen.getByLabelText('Selected date')).toHaveTextContent('2026-12-15');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Purchase date/ })).toHaveFocus();
  });

  it('clears a value and respects date bounds', async () => {
    render(<Example min="2026-11-20" max="2026-12-10" />);
    await userEvent.click(screen.getByRole('button', { name: /Purchase date/ }));
    expect(screen.getByRole('button', { name: /November 15/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /November 20/ })).toBeEnabled();
    await userEvent.click(screen.getByRole('button', { name: /next month/i }));
    expect(screen.getByRole('button', { name: /December 10/ })).toBeEnabled();
    expect(screen.getByRole('button', { name: /December 11/ })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByLabelText('Selected date')).toHaveTextContent('empty');
  });

  it('uses the actual local day for Today rather than the mockup fixed date', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 1, 12));
    render(<Example />);
    await userEvent.click(screen.getByRole('button', { name: /Purchase date/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Today' }));
    expect(screen.getByLabelText('Selected date')).toHaveTextContent('2026-12-01');
  });

  it('associates validation with its trigger and supports Escape', async () => {
    render(
      <ThemeProvider>
        <DatePicker label="Purchase date" value="" onValueChange={() => {}} error="Choose a date" />
      </ThemeProvider>,
    );
    const trigger = screen.getByRole('button', { name: /Purchase date/ });
    expect(trigger).toHaveAccessibleDescription('Choose a date');
    expect(trigger).toHaveAttribute('aria-invalid', 'true');
    await userEvent.click(trigger);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
