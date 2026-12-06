import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import enMessages from '../../messages/en.json';
import { LanguageSwitcher } from './language-switcher';

const refreshMock = vi.fn();
const setLocaleMock = vi.fn().mockResolvedValue(undefined);

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: refreshMock }),
}));

vi.mock('@/i18n/actions', () => ({
  setLocaleAction: (...args: unknown[]) => setLocaleMock(...args),
}));

describe('LanguageSwitcher', () => {
  it('marks the active locale and switches to Vietnamese on click', async () => {
    const user = userEvent.setup();
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <LanguageSwitcher />
      </NextIntlClientProvider>,
    );

    const enButton = screen.getByRole('button', { name: /en/i });
    const viButton = screen.getByRole('button', { name: /vi/i });

    expect(enButton).toHaveAttribute('aria-pressed', 'true');
    expect(viButton).toHaveAttribute('aria-pressed', 'false');

    await user.click(viButton);

    await waitFor(() => {
      expect(setLocaleMock).toHaveBeenCalledWith('vi');
      expect(refreshMock).toHaveBeenCalledTimes(1);
    });
  });
});
