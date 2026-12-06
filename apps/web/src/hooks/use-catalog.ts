'use client';

import type { ImportMapping, ImportPresetConfig, ImportPreviewRowDto } from '@cine-vault/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import {
  addMovieToCollection,
  addToWatchlist,
  confirmImportWorkbook,
  createCollection,
  createPurchaseBatch,
  deleteCollection,
  deleteImportPreset,
  deletePurchaseBatch,
  fetchCollections,
  fetchDashboardSummary,
  fetchImportPresets,
  fetchImports,
  fetchPurchaseById,
  fetchPurchases,
  fetchWatchlist,
  inspectImportWorkbook,
  parseImportWorkbook,
  removeFromWatchlist,
  removeMovieFromCollection,
  saveImportPreset,
} from '@/lib/api/client';
import { useUiStore } from '@/stores/ui-store';

export function useDashboardSummaryQuery(enabled: boolean) {
  const locale = useLocale();
  return useQuery({
    queryKey: ['dashboard', 'summary', locale],
    queryFn: () => fetchDashboardSummary(locale),
    enabled,
  });
}

export function usePurchasesQuery(enabled: boolean) {
  const locale = useLocale();
  return useQuery({
    queryKey: ['purchases', locale],
    queryFn: () => fetchPurchases(locale),
    enabled,
  });
}

export function usePurchaseDetailQuery(batchId: string, enabled: boolean) {
  const locale = useLocale();
  return useQuery({
    queryKey: ['purchases', 'detail', batchId, locale],
    queryFn: () => fetchPurchaseById(batchId, locale),
    enabled: enabled && Boolean(batchId),
  });
}

export function usePurchaseMutations() {
  const locale = useLocale();
  const queryClient = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const createMutation = useMutation({
    mutationFn: (payload: {
      title: string;
      vendor?: string;
      purchasedAt?: string;
      totalPrice?: number;
      notes?: string;
    }) => createPurchaseBatch(payload, locale),
    onSuccess: (batch) => {
      void queryClient.invalidateQueries({ queryKey: ['purchases'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      pushToast({
        tone: 'success',
        title: locale === 'vi' ? 'Đã tạo đợt mua mới' : 'Purchase batch created',
        description: batch.title,
      });
    },
    onError: (err: Error) => {
      pushToast({ tone: 'error', title: err.message });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deletePurchaseBatch(id, locale),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['purchases'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      pushToast({
        tone: 'info',
        title: locale === 'vi' ? 'Đã xóa đợt mua' : 'Purchase batch deleted',
      });
    },
    onError: (err: Error) => {
      pushToast({ tone: 'error', title: err.message });
    },
  });

  return { createMutation, deleteMutation };
}

export function useImportsQuery(enabled: boolean) {
  const locale = useLocale();
  return useQuery({
    queryKey: ['imports', locale],
    queryFn: () => fetchImports(locale),
    enabled,
  });
}

export function useImportPresetsQuery(enabled: boolean) {
  const locale = useLocale();
  return useQuery({
    queryKey: ['imports', 'presets', locale],
    queryFn: () => fetchImportPresets(locale),
    enabled,
  });
}

export function useImportMutations() {
  const locale = useLocale();
  const queryClient = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const inspectMutation = useMutation({
    mutationFn: (payload: {
      fileName: string;
      fileBase64: string;
      sheetName?: string;
      headerRow?: number;
    }) => inspectImportWorkbook(payload, locale),
    onError: (err: Error) => {
      pushToast({ tone: 'error', title: err.message });
    },
  });

  const parseMutation = useMutation({
    mutationFn: (payload: {
      fileName: string;
      fileBase64: string;
      sheetName?: string;
      headerRow?: number;
      sampleLimit?: number;
      mapping?: ImportMapping;
      pipelineConfig?: Partial<ImportPresetConfig>;
    }) => parseImportWorkbook(payload, locale),
    onError: (err: Error) => {
      pushToast({ tone: 'error', title: err.message });
    },
  });

  const savePresetMutation = useMutation({
    mutationFn: (payload: { name: string; vendor?: string; config: ImportPresetConfig }) =>
      saveImportPreset(payload, locale),
    onSuccess: (preset) => {
      void queryClient.invalidateQueries({ queryKey: ['imports', 'presets'] });
      pushToast({
        tone: 'success',
        title: locale === 'vi' ? 'Đã lưu mẫu nhập Excel' : 'Import preset saved',
        description: preset.name,
      });
    },
    onError: (err: Error) => {
      pushToast({ tone: 'error', title: err.message });
    },
  });

  const deletePresetMutation = useMutation({
    mutationFn: (id: string) => deleteImportPreset(id, locale),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['imports', 'presets'] });
    },
  });

  const confirmMutation = useMutation({
    mutationFn: (payload: {
      fileName: string;
      batchTitle: string;
      vendor?: string;
      purchasedAt?: string;
      totalPrice?: number;
      existingBatchId?: string;
      existingImportRecordId?: string;
      skippedRowsCount?: number;
      rows: ImportPreviewRowDto[];
    }) => confirmImportWorkbook(payload, locale),
    onSuccess: ({ importRecord }) => {
      void queryClient.invalidateQueries({ queryKey: ['imports'] });
      void queryClient.invalidateQueries({ queryKey: ['movies'] });
      void queryClient.invalidateQueries({ queryKey: ['purchases'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      pushToast({
        tone: 'success',
        title: locale === 'vi' ? 'Đã nhập danh sách phim thành công' : 'Excel import completed',
        description: `${importRecord.createdMovies} movies · ${importRecord.createdCopies} discs`,
      });
    },
    onError: (err: Error) => {
      pushToast({ tone: 'error', title: err.message });
    },
  });

  return {
    inspectMutation,
    parseMutation,
    savePresetMutation,
    deletePresetMutation,
    confirmMutation,
  };
}

export function useWatchlistQuery(enabled: boolean) {
  const locale = useLocale();
  return useQuery({
    queryKey: ['watchlist', locale],
    queryFn: () => fetchWatchlist(locale),
    enabled,
  });
}

export function useWatchlistMutations() {
  const locale = useLocale();
  const queryClient = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const addMutation = useMutation({
    mutationFn: (payload: { movieId: string; priority?: string; notes?: string }) =>
      addToWatchlist(payload, locale),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['watchlist'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      pushToast({
        tone: 'success',
        title: locale === 'vi' ? 'Đã thêm vào Watchlist' : 'Added to watchlist',
      });
    },
    onError: (err: Error) => {
      pushToast({ tone: 'error', title: err.message });
    },
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => removeFromWatchlist(id, locale),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['watchlist'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      pushToast({
        tone: 'info',
        title: locale === 'vi' ? 'Đã gỡ khỏi Watchlist' : 'Removed from watchlist',
      });
    },
    onError: (err: Error) => {
      pushToast({ tone: 'error', title: err.message });
    },
  });

  return { addMutation, removeMutation };
}

export function useCollectionsQuery(enabled: boolean) {
  const locale = useLocale();
  return useQuery({
    queryKey: ['collections', locale],
    queryFn: () => fetchCollections(locale),
    enabled,
  });
}

export function useCollectionMutations() {
  const locale = useLocale();
  const queryClient = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const createMutation = useMutation({
    mutationFn: (payload: { name: string; description?: string }) =>
      createCollection(payload, locale),
    onSuccess: (col) => {
      void queryClient.invalidateQueries({ queryKey: ['collections'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      pushToast({
        tone: 'success',
        title: locale === 'vi' ? 'Đã tạo bộ sưu tập mới' : 'Collection created',
        description: col.name,
      });
    },
    onError: (err: Error) => {
      pushToast({ tone: 'error', title: err.message });
    },
  });

  const addMovieMutation = useMutation({
    mutationFn: ({ collectionId, movieId }: { collectionId: string; movieId: string }) =>
      addMovieToCollection(collectionId, movieId, locale),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['collections'] });
      pushToast({
        tone: 'success',
        title: locale === 'vi' ? 'Đã thêm phim vào bộ sưu tập' : 'Movie added to collection',
      });
    },
    onError: (err: Error) => {
      pushToast({ tone: 'error', title: err.message });
    },
  });

  const removeMovieMutation = useMutation({
    mutationFn: ({ collectionId, movieId }: { collectionId: string; movieId: string }) =>
      removeMovieFromCollection(collectionId, movieId, locale),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['collections'] });
      pushToast({
        tone: 'info',
        title: locale === 'vi' ? 'Đã gỡ phim khỏi bộ sưu tập' : 'Movie removed from collection',
      });
    },
    onError: (err: Error) => {
      pushToast({ tone: 'error', title: err.message });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCollection(id, locale),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['collections'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      pushToast({
        tone: 'info',
        title: locale === 'vi' ? 'Đã xóa bộ sưu tập' : 'Collection deleted',
      });
    },
    onError: (err: Error) => {
      pushToast({ tone: 'error', title: err.message });
    },
  });

  return { createMutation, addMovieMutation, removeMovieMutation, deleteMutation };
}
