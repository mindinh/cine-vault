'use server';

import { LOCALE_COOKIE_NAME, resolveLocale, type Locale } from '@cine-vault/shared';
import { cookies } from 'next/headers';

export async function setLocaleAction(nextLocale: Locale): Promise<void> {
  const locale = resolveLocale(nextLocale);
  const cookieStore = await cookies();

  cookieStore.set(LOCALE_COOKIE_NAME, locale, {
    path: '/',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 365,
  });
}
