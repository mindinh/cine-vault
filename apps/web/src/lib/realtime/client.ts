'use client';

import { createRealtimeClient, type RealtimeClient } from '@neon/realtime/client';

export function createCineVaultRealtimeClient(): RealtimeClient {
  const url = process.env.NEXT_PUBLIC_NEON_REALTIME_URL;
  if (!url) {
    throw new Error('NEXT_PUBLIC_NEON_REALTIME_URL is not configured.');
  }

  return createRealtimeClient({ url });
}
