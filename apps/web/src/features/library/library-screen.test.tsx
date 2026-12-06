import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '@/components/theme-provider';
import enMessages from '../../../messages/en.json';
import viMessages from '../../../messages/vi.json';
import { LibraryScreen } from './library-screen';

function renderLibrary(locale: 'en' | 'vi' = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'vi' ? viMessages : enMessages}>
      <ThemeProvider>
        <LibraryScreen />
      </ThemeProvider>
    </NextIntlClientProvider>,
  );
}

describe('LibraryScreen', () => {
  it('filters Vietnamese titles without accents', async () => {
    const user = userEvent.setup();
    renderLibrary('en');

    const searchInput = screen.getByRole('textbox', { name: 'Search collection' });
    await user.type(searchInput, 'mat biec');

    expect(screen.getByRole('link', { name: 'Mắt biếc' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Interstellar' })).not.toBeInTheDocument();
  });

  it('renders translated Add Copy dialog labels in Vietnamese', async () => {
    const user = userEvent.setup();
    renderLibrary('vi');

    await user.click(screen.getByRole('button', { name: 'Thêm bản phim' }));

    expect(screen.getByRole('heading', { name: 'Thêm bản phim' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Tên phim/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Mã số đĩa/)).toBeInTheDocument();
    expect(screen.getByText('Giữ lại các số 0 ở đầu')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lưu bản phim' })).toBeDisabled();
  });
});
