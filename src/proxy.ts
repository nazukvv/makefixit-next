import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

// В Next 16 middleware.ts переименован в proxy.ts, а экспорт — в proxy.
// Рантайм здесь nodejs и не настраивается.
export const proxy = createMiddleware(routing);
export default proxy;

export const config = {
  // Локализуем только публичную часть.
  // /admin, /api, статика и файлы с расширением проходят мимо.
  matcher: ['/', '/(ru|cs|en)/:path*', '/((?!admin|api|_next|_vercel|.*\\..*).*)'],
};
