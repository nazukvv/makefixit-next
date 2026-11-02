import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { routing } from '@/i18n/routing';
import { SITE } from '@/lib/site';

type PageMeta = {
  locale: string;
  /** Путь без локали: '' для главной, '/services', '/portfolio/abc' */
  path?: string;
  title: string;
  description: string;
  images?: string[];
};

/**
 * title, description, canonical, hreflang и Open Graph публичной страницы.
 * openGraph при слиянии с layout заменяется целиком, поэтому собирается здесь
 * полностью. Query в адреса не попадает: /ru/portfolio?category=PC
 * канонизируется на /ru/portfolio.
 */
export const pageMetadata = ({ locale, path = '', title, description, images }: PageMeta): Metadata => {
  // /foo.bar минует proxy и доходит сюда с locale='foo.bar'. Это будущий 404,
  // объявлять его адрес каноническим нельзя.
  if (!hasLocale(routing.locales, locale)) return { title, description };

  const url = (l: string) => `${SITE.url}/${l}${path}`;

  return {
    title,
    description,
    alternates: {
      canonical: url(locale),
      languages: {
        ...Object.fromEntries(routing.locales.map((l) => [l, url(l)])),
        'x-default': url(routing.defaultLocale),
      },
    },
    openGraph: {
      type: 'website',
      siteName: SITE.name,
      locale,
      title,
      description,
      url: url(locale),
      images,
    },
  };
};
