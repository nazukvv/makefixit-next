'use client';

import Script from 'next/script';

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/**
 * Виджет Cloudflare Turnstile.
 * Если ключ не задан (локальная разработка), не рендерится вообще —
 * серверная проверка в этом случае тоже пропускается, см. lib/antispam.
 */
export function Turnstile() {
  if (!SITE_KEY) return null;

  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
      <div className="cf-turnstile" data-sitekey={SITE_KEY} data-theme="auto" data-size="flexible" />
    </>
  );
}
