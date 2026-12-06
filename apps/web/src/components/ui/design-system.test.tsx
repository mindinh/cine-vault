import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/components/theme-provider';
import { ConfirmDialog, NumberInput, SearchInput, SegmentedControl } from './index';

describe('Studio Design System primitives', () => {
  it('SegmentedControl switches active option and updates aria-pressed', async () => {
    const user = userEvent.setup();
    function Harness() {
      const [val, setVal] = useState('all');
      return (
        <SegmentedControl
          aria-label="Filter quality"
          value={val}
          onValueChange={setVal}
          options={[
            { value: 'all', label: 'All' },
            { value: '4k', label: '4K' },
          ]}
        />
      );
    }

    render(
      <ThemeProvider>
        <Harness />
      </ThemeProvider>,
    );

    const allBtn = screen.getByRole('button', { name: 'All' });
    const fourKBtn = screen.getByRole('button', { name: '4K' });
    expect(allBtn).toHaveAttribute('aria-pressed', 'true');
    await user.click(fourKBtn);
    expect(fourKBtn).toHaveAttribute('aria-pressed', 'true');
    expect(allBtn).toHaveAttribute('aria-pressed', 'false');
  });

  it('SearchInput shows clear button when non-empty and clears value on click', async () => {
    const user = userEvent.setup();
    function Harness() {
      const [q, setQ] = useState('');
      return (
        <SearchInput
          label="Search movies"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onClear={() => setQ('')}
        />
      );
    }

    render(
      <ThemeProvider>
        <Harness />
      </ThemeProvider>,
    );

    const input = screen.getByLabelText('Search movies');
    await user.type(input, 'Dune');
    expect(input).toHaveValue('Dune');

    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(input).toHaveValue('');
  });

  it('NumberInput strips non-numeric characters and renders custom unit suffix', async () => {
    const user = userEvent.setup();
    function Harness() {
      const [amount, setAmount] = useState('');
      return <NumberInput label="Price" unit="VND" value={amount} onValueChange={setAmount} />;
    }

    render(
      <ThemeProvider>
        <Harness />
      </ThemeProvider>,
    );

    const input = screen.getByLabelText('Price');
    await user.type(input, '35ab000');
    expect(input).toHaveValue('35000');
    expect(screen.getByText('VND')).toBeInTheDocument();
  });

  it('ConfirmDialog renders prompt and fires onConfirm when clicked', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();

    render(
      <ThemeProvider>
        <ConfirmDialog
          open
          onOpenChange={vi.fn()}
          title="Delete movie?"
          description="This removes all copies."
          confirmLabel="Delete"
          cancelLabel="Cancel"
          onConfirm={onConfirm}
        />
      </ThemeProvider>,
    );

    expect(screen.getByRole('dialog', { name: 'Delete movie?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
