import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  // Самодостаточный бандл: .next/standalone содержит сервер и только те
  // node_modules, что реально нужны в рантайме. Для хостинга с 1 ГБ диска
  // и 256 МБ RAM это разница между «влезает» и «нет».
  output: 'standalone',

  // Resend лениво импортирует @react-email/render — он нужен только для
  // React-шаблонов писем, а мы шлём готовый HTML. Оставляем пакет внешним,
  // чтобы бандлер не пытался разрешить этот импорт.
  serverExternalPackages: ['resend'],

  images: {
    formats: ['image/avif', 'image/webp'],
  },
};

export default withNextIntl(nextConfig);
