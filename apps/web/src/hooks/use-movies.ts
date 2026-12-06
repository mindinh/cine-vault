'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import {
  addMovieCopy,
  createMovie,
  deleteMovie,
  deleteMovieCopy,
  enrichMovieFromTmdb,
  fetchMovieById,
  fetchMovieFacets,
  fetchMovies,
  fetchRandomMovie,
  fetchTmdbStatus,
  searchTmdbMovies,
  type CreateCopyPayload,
  type CreateMoviePayload,
  type ListMoviesParams,
  type UpdateMoviePayload,
  updateMovie,
} from '@/lib/api/client';
import { useUiStore } from '@/stores/ui-store';

export function useMoviesQuery(params: ListMoviesParams, enabled: boolean) {
  const locale = useLocale();
  return useQuery({
    queryKey: ['movies', params, locale],
    queryFn: () => fetchMovies(params, locale),
    enabled,
  });
}

export function useMovieFacetsQuery(enabled: boolean) {
  const locale = useLocale();
  return useQuery({
    queryKey: ['movies', 'facets', locale],
    queryFn: () => fetchMovieFacets(locale),
    enabled,
  });
}

export function useMovieDetailQuery(movieId: string, enabled: boolean) {
  const locale = useLocale();
  return useQuery({
    queryKey: ['movies', 'detail', movieId, locale],
    queryFn: () => fetchMovieById(movieId, locale),
    enabled: enabled && Boolean(movieId),
  });
}

export function useTmdbStatusQuery(enabled: boolean) {
  const locale = useLocale();
  return useQuery({
    queryKey: ['tmdb', 'status', locale],
    queryFn: () => fetchTmdbStatus(locale),
    enabled,
  });
}

export function useTmdbSearchQuery(query: string, year: number | undefined, enabled: boolean) {
  const locale = useLocale();
  return useQuery({
    queryKey: ['tmdb', 'search', query, year ?? null, locale],
    queryFn: () => searchTmdbMovies(query, year, locale),
    enabled: enabled && Boolean(query.trim()),
  });
}

export function useTmdbMutations() {
  const locale = useLocale();
  const queryClient = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const enrichMutation = useMutation({
    mutationFn: ({
      movieId,
      tmdbId,
      overwrite = false,
    }: {
      movieId: string;
      tmdbId: number;
      overwrite?: boolean;
    }) => enrichMovieFromTmdb(movieId, { tmdbId, overwrite }, locale),
    onSuccess: (movie) => {
      void queryClient.invalidateQueries({ queryKey: ['movies'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      pushToast({
        tone: 'success',
        title: locale === 'vi' ? 'Đã cập nhật thông tin từ TMDB' : 'Updated metadata from TMDB',
        description: movie.title,
      });
    },
    onError: (err: Error) => {
      pushToast({ tone: 'error', title: err.message });
    },
  });

  return { enrichMutation };
}

export function useMovieMutations() {
  const locale = useLocale();
  const queryClient = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  function invalidateCatalog() {
    void queryClient.invalidateQueries({ queryKey: ['movies'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  }

  const createMutation = useMutation({
    mutationFn: (payload: CreateMoviePayload) => createMovie(payload, locale),
    onSuccess: (movie) => {
      invalidateCatalog();
      pushToast({
        tone: 'success',
        title: locale === 'vi' ? 'Đã thêm phim mới' : 'Movie saved',
        description: movie.title,
      });
    },
    onError: (err: Error) => {
      pushToast({ tone: 'error', title: err.message });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateMoviePayload }) =>
      updateMovie(id, payload, locale),
    onSuccess: (movie) => {
      invalidateCatalog();
      pushToast({
        tone: 'success',
        title: locale === 'vi' ? 'Đã cập nhật phim' : 'Movie updated',
        description: movie.title,
      });
    },
    onError: (err: Error) => {
      pushToast({ tone: 'error', title: err.message });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteMovie(id, locale),
    onSuccess: () => {
      invalidateCatalog();
      pushToast({
        tone: 'info',
        title: locale === 'vi' ? 'Đã xóa phim khỏi thư viện' : 'Movie removed from catalog',
      });
    },
    onError: (err: Error) => {
      pushToast({ tone: 'error', title: err.message });
    },
  });

  const addCopyMutation = useMutation({
    mutationFn: ({ movieId, payload }: { movieId: string; payload: CreateCopyPayload }) =>
      addMovieCopy(movieId, payload, locale),
    onSuccess: () => {
      invalidateCatalog();
      pushToast({
        tone: 'success',
        title: locale === 'vi' ? 'Đã thêm bản lưu trữ mới' : 'Copy added to catalog',
      });
    },
    onError: (err: Error) => {
      pushToast({ tone: 'error', title: err.message });
    },
  });

  const deleteCopyMutation = useMutation({
    mutationFn: (copyId: string) => deleteMovieCopy(copyId, locale),
    onSuccess: () => {
      invalidateCatalog();
      pushToast({
        tone: 'info',
        title: locale === 'vi' ? 'Đã xóa bản lưu trữ' : 'Copy removed',
      });
    },
    onError: (err: Error) => {
      pushToast({ tone: 'error', title: err.message });
    },
  });

  const randomMutation = useMutation({
    mutationFn: (format?: string) => fetchRandomMovie(format, locale),
    onError: (err: Error) => {
      pushToast({ tone: 'error', title: err.message });
    },
  });

  return {
    createMutation,
    updateMutation,
    deleteMutation,
    addCopyMutation,
    deleteCopyMutation,
    randomMutation,
  };
}
