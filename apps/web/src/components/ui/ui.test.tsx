import { createRef } from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider, useTheme } from '@/components/theme-provider';
import { Button, Checkbox, Dialog, IconButton, Input, Pagination, Select } from './index';

afterEach(cleanup);

describe('UI foundation', () => {
  it('forwards a select control ref and external validation attributes', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <ThemeProvider>
        <Select
          label="Quality"
          options={[{ value: '4k', label: '4K' }]}
          triggerProps={{ ref, 'aria-invalid': true, 'aria-describedby': 'quality-error' }}
        />
        <p id="quality-error">Choose a quality</p>
      </ThemeProvider>,
    );
    const combobox = screen.getByRole('combobox', { name: 'Quality' });
    expect(ref.current).toBe(combobox);
    expect(combobox).toHaveAttribute('aria-invalid', 'true');
    expect(combobox).toHaveAccessibleDescription('Choose a quality');
  });
  it('preserves native button behavior and names icon actions', async () => {
    const onClick = vi.fn();
    render(
      <>
        <Button disabled onClick={onClick}>
          Save
        </Button>
        <IconButton label="Add movie">+</IconButton>
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Add movie' })).toHaveAttribute('type', 'button');
  });

  it('associates labels, hints and errors with the input', () => {
    render(
      <Input
        label="Movie title"
        hint="Vietnamese or original title"
        error="Title is required"
        required
      />,
    );
    const field = screen.getByRole('textbox', { name: /Movie title/ });
    expect(field).toBeRequired();
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription('Vietnamese or original title Title is required');
  });

  it('supports keyboard checkbox changes', async () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox label="Favorites only" onCheckedChange={onCheckedChange} />);
    const checkbox = screen.getByRole('checkbox', { name: 'Favorites only' });
    checkbox.focus();
    await userEvent.keyboard(' ');
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it('opens a themed dialog, names it, dismisses it with Escape and restores focus', async () => {
    render(
      <ThemeProvider defaultTheme="studio" defaultAccent="terracotta">
        <Dialog
          title="Add a copy"
          description="Describe your copy"
          trigger={<Button>Add copy</Button>}
        >
          <Input label="Catalog number" />
        </Dialog>
      </ThemeProvider>,
    );
    const trigger = screen.getByRole('button', { name: 'Add copy' });
    await userEvent.click(trigger);
    const dialog = screen.getByRole('dialog', { name: 'Add a copy' });
    expect(dialog.closest('[data-accent]')).toHaveAttribute('data-accent', 'terracotta');
    expect(within(dialog).getByRole('textbox', { name: 'Catalog number' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('selects an option using the keyboard', async () => {
    const onValueChange = vi.fn();
    render(
      <ThemeProvider>
        <Select
          label="Quality"
          options={[
            { value: '4k', label: '4K UHD' },
            { value: 'hd', label: '1080p' },
          ]}
          onValueChange={onValueChange}
        />
      </ThemeProvider>,
    );
    screen.getByRole('combobox', { name: 'Quality' }).focus();
    await userEvent.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenCalledWith('4k');
  });

  it('bounds pagination and represents an empty collection', async () => {
    const onPageChange = vi.fn();
    const view = render(
      <Pagination page={1} pageSize={25} totalItems={26} onPageChange={onPageChange} />,
    );
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
    view.rerender(<Pagination page={1} pageSize={25} totalItems={0} onPageChange={onPageChange} />);
    expect(screen.getByText('0–0 of 0')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  });

  it('updates a scoped theme without a database or browser storage', async () => {
    function Controls() {
      const { setTheme, setAccent, setDensity } = useTheme();
      return (
        <Button
          onClick={() => {
            setTheme('studio');
            setAccent('sage');
            setDensity('compact');
          }}
        >
          Customize
        </Button>
      );
    }
    render(
      <ThemeProvider>
        <Controls />
      </ThemeProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Customize' }));
    const theme = screen.getByRole('button', { name: 'Customize' }).closest('[data-theme]');
    expect(theme).toHaveAttribute('data-theme', 'studio');
    expect(theme).toHaveAttribute('data-accent', 'sage');
    expect(theme).toHaveAttribute('data-density', 'compact');
  });
});
