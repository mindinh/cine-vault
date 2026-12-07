import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/components/theme-provider';
import * as apiClient from '@/lib/api/client';
import enMessages from '../../../messages/en.json';
import viMessages from '../../../messages/vi.json';
import { LibraryScreen } from './library-screen';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock('@/lib/api/client', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api/client')>('@/lib/api/client');
  return {
    ...actual,
    fetchMe: vi.fn(),
    fetchMovies: vi.fn(),
    fetchMovieFacets: vi.fn().mockResolvedValue({
      formats: [
        { value: '2D 25G', count: 3 },
        { value: '4K 66G', count: 2 },
      ],
      years: [2026, 2019],
      genres: ['Drama'],
    }),
    fetchTmdbStatus: vi.fn().mockResolvedValue({ configured: true }),
    fetchRandomMovie: vi.fn(),
    downloadCopiesXlsx: vi.fn(),
    createMovie: vi.fn(),
    updateMovie: vi.fn(),
    deleteMovie: vi.fn(),
  };
});

function renderLibrary(locale: 'en' | 'vi' = 'en') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale={locale} messages={locale === 'vi' ? viMessages : enMessages}>
        <ThemeProvider>
          <LibraryScreen />
        </ThemeProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe('LibraryScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(apiClient.fetchMovieFacets).mockResolvedValue({
      formats: [
        { value: '2D 25G', count: 3 },
        { value: '4K 66G', count: 2 },
      ],
      years: [2026, 2019],
      genres: ['Drama'],
    });
    vi.mocked(apiClient.fetchTmdbStatus).mockResolvedValue({ configured: true });
  });

  it('shows sign-in prompt when user is not authenticated', async () => {
    vi.mocked(apiClient.fetchMe).mockRejectedValue(
      new apiClient.ApiError(401, ['Authentication required.']),
    );

    renderLibrary('en');

    expect(await screen.findByText('Sign in to view the movie library')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
  });

  it('allows regular user to browse shared catalog with dynamic format chips and no admin controls', async () => {
    vi.mocked(apiClient.fetchMe).mockResolvedValue({
      authenticated: true,
      user: { id: 'u-1', email: 'viewer@example.com', role: 'user' },
    });
    vi.mocked(apiClient.fetchMovies).mockResolvedValue({
      items: [
        {
          id: 'm-1',
          title: 'Mắt biếc',
          originalTitle: null,
          vietnameseTitle: 'Mắt biếc',
          releaseYear: 2019,
          overview: null,
          genres: ['Drama'],
          runtimeMinutes: null,
          posterKey: null,
          tmdbId: null,
          imdbId: null,
          posterUrl: null,
          backdropUrl: null,
          tmdbRating: null,
          director: null,
          cast: [],
          enrichedAt: null,
          createdAt: '2026-12-06T00:00:00.000Z',
          updatedAt: '2026-12-06T00:00:00.000Z',
          copies: [
            {
              id: 'c-1',
              movieId: 'm-1',
              purchaseBatchId: null,
              purchaseBatchTitle: null,
              homeCode: 'H-001',
              catalogNumber: '0012',
              format: '2D 25G',
              audioSpec: 'TrueHD 7.1.4',
              edition: 'Theatrical',
              rawTitle: null,
              price: null,
              fileSizeMb: null,
              notes: null,
              createdAt: '2026-12-06T00:00:00.000Z',
            },
          ],
        },
      ],
      page: 1,
      limit: 20,
      total: 1,
    });

    renderLibrary('en');

    expect(await screen.findByText('H-001')).toBeInTheDocument();
    expect(screen.getByText('0012')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /2D 25G/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add a movie copy' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Delete/i })).not.toBeInTheDocument();
  });

  it('lets admin submit a new movie copy with custom format and audioSpec in Vietnamese UI', async () => {
    const user = userEvent.setup();
    vi.mocked(apiClient.fetchMe).mockResolvedValue({
      authenticated: true,
      user: { id: 'a-1', email: 'admin@example.com', role: 'admin' },
    });
    vi.mocked(apiClient.fetchMovies).mockResolvedValue({
      items: [],
      page: 1,
      limit: 20,
      total: 0,
    });
    vi.mocked(apiClient.createMovie).mockResolvedValue({
      id: 'm-new',
      title: 'Other Mommy',
      originalTitle: null,
      vietnameseTitle: null,
      releaseYear: 2026,
      overview: null,
      genres: [],
      runtimeMinutes: null,
      posterKey: null,
      tmdbId: null,
      imdbId: null,
      posterUrl: null,
      backdropUrl: null,
      tmdbRating: null,
      director: null,
      cast: [],
      enrichedAt: null,
      createdAt: '2026-12-06T00:00:00.000Z',
      updatedAt: '2026-12-06T00:00:00.000Z',
      copies: [],
    });

    renderLibrary('vi');

    await user.click(await screen.findByRole('button', { name: 'Thêm bản phim' }));
    await user.type(screen.getByLabelText(/Tên phim/), 'Other Mommy');
    await user.type(screen.getByLabelText(/ID ở nhà/), 'H-001');
    await user.type(screen.getByLabelText(/Mã chỗ bán/), 'B7074');
    await user.type(screen.getByRole('combobox', { name: /Định dạng/ }), '2D 25G');
    await user.type(screen.getByLabelText(/Âm thanh/), 'TrueHD 7.1.4 Dolby Atmos');
    await user.click(screen.getByRole('button', { name: 'Lưu bản phim' }));

    await waitFor(() => {
      expect(apiClient.createMovie).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Other Mommy',
          homeCode: 'H-001',
          catalogNumber: 'B7074',
          format: '2D 25G',
          audioSpec: 'TrueHD 7.1.4 Dolby Atmos',
        }),
        'vi',
      );
    });
  });

  it('lets admin open Edit dialog, update movie, and submit PATCH payload', async () => {
    const user = userEvent.setup();
    vi.mocked(apiClient.fetchMe).mockResolvedValue({
      authenticated: true,
      user: { id: 'a-1', email: 'admin@example.com', role: 'admin' },
    });
    vi.mocked(apiClient.fetchMovies).mockResolvedValue({
      items: [
        {
          id: 'm-1',
          title: 'Interstellar',
          originalTitle: null,
          vietnameseTitle: null,
          releaseYear: 2014,
          overview: null,
          genres: [],
          runtimeMinutes: null,
          posterKey: null,
          tmdbId: null,
          imdbId: null,
          posterUrl: null,
          backdropUrl: null,
          tmdbRating: null,
          director: null,
          cast: [],
          enrichedAt: null,
          createdAt: '2026-12-06T00:00:00.000Z',
          updatedAt: '2026-12-06T00:00:00.000Z',
          copies: [],
        },
      ],
      page: 1,
      limit: 20,
      total: 1,
    });
    vi.mocked(apiClient.updateMovie).mockResolvedValue({
      id: 'm-1',
      title: 'Interstellar',
      originalTitle: null,
      vietnameseTitle: 'Hố đen tử thần',
      releaseYear: 2014,
      overview: null,
      genres: [],
      runtimeMinutes: null,
      posterKey: null,
      tmdbId: null,
      imdbId: null,
      posterUrl: null,
      backdropUrl: null,
      tmdbRating: null,
      director: null,
      cast: [],
      enrichedAt: null,
      createdAt: '2026-12-06T00:00:00.000Z',
      updatedAt: '2026-12-06T00:00:00.000Z',
      copies: [],
    });

    renderLibrary('vi');

    await user.click(await screen.findByRole('button', { name: 'Sửa Interstellar' }));
    expect(screen.getByRole('heading', { name: 'Sửa thông tin phim' })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Tên tiếng Việt/), 'Hố đen tử thần');
    await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

    await waitFor(() => {
      expect(apiClient.updateMovie).toHaveBeenCalledWith(
        'm-1',
        {
          title: 'Interstellar',
          vietnameseTitle: 'Hố đen tử thần',
          releaseYear: 2014,
        },
        'vi',
      );
    });
  });
});
