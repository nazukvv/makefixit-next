import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.privacy' });
  // Страница нужна людям и юридически, но в поиске не нужна
  return {
    ...pageMetadata({ locale, path: '/privacy', title: t('title'), description: t('description') }),
    robots: { index: false, follow: true },
  };
}

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('privacy');

  const sections = [1, 2, 3, 4, 5, 6, 7] as const;

  return (
    <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
      <h1 className="heading-page">{t('h1')}</h1>
      <p className="mt-3 text-sm text-muted-foreground">{t('updated')}</p>
      <p className="mt-6 leading-relaxed">{t('intro')}</p>

      <div className="mt-10 space-y-8">
        {sections.map((n) => (
          <div key={n}>
            <h2 className="text-lg font-semibold">{t(`s${n}` as 's1')}</h2>
            <p className="mt-2 leading-relaxed text-muted-foreground">{t(`s${n}text` as 's1text')}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
