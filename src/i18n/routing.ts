import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['ru', 'cs', 'en'],
  defaultLocale: 'ru',
  // Префикс всегда в адресе — включая дефолтный /ru.
  // Так у каждого языка свой канонический URL, что и нужно поисковикам.
  localePrefix: 'always',
  // Middleware по умолчанию дублирует hreflang в заголовке Link: с x-default на
  // адрес без локали и с хостом из запроса, вопреки тегам страницы. Источник
  // один — pageMetadata; заодно 404 не получают hreflang.
  alternateLinks: false,
});

export type AppLocale = (typeof routing.locales)[number];
