import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';
import { SITE } from '@/lib/site';

const PAGES = ['', '/services', '/portfolio', '/reviews', '/about', '/contacts'] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  return routing.locales.flatMap((locale) =>
    PAGES.map((page) => ({
      url: `${SITE.url}/${locale}${page}`,
      lastModified: now,
      changeFrequency: 'monthly' as const,
      priority: page === '' ? 1 : 0.8,
      alternates: {
        languages: Object.fromEntries(routing.locales.map((l) => [l, `${SITE.url}/${l}${page}`])),
      },
    })),
  );
}
