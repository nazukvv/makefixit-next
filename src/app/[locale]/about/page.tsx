import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { LinkButton } from '@/components/ui/link-button';
import { ProcessSteps } from '@/components/process-steps';
import { getContentBlocks } from '@/lib/queries';
import { getProcessSteps } from '@/lib/process';
import { pageMetadata } from '@/lib/seo';
import type { Locale } from '@/lib/validation';
import { ArrowRight } from 'lucide-react';

// Страница читает базу, поэтому рендерится по запросу, а не на сборке.
// Причина в схеме деплоя: бандл собирается на машине разработчика, и любой
// пререндер зашил бы в HTML содержимое дев-базы, а не боевой. Побочный
// плюс — сборке вообще не нужен доступ к БД, она проходит где угодно.
export const dynamic = 'force-dynamic';


export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.about' });
  return pageMetadata({ locale, path: '/about', title: t('title'), description: t('description') });
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const l = locale as Locale;

  const t = await getTranslations('about');
  const tn = await getTranslations('nav');

  const [steps, blocks] = await Promise.all([getProcessSteps(l), getContentBlocks(l)]);

  return (
    <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
      <h1 className="heading-page">{t('h1')}</h1>
      <p className="mt-4 text-base text-muted-foreground sm:text-lg">{t('lead')}</p>

      <ProcessSteps steps={steps} className="mt-14" />

      <div className="mt-16 rounded-2xl border border-border bg-muted/30 p-6 sm:p-10">
        <h2 className="heading-block">{t('whoTitle')}</h2>
        <p className="mt-4 leading-relaxed text-muted-foreground">
          {blocks['about.whoText'] || t('whoText')}
        </p>
        <LinkButton href="/contacts#lead" size="lg" className="mt-6">
          {tn('cta')}
          <ArrowRight className="size-4" aria-hidden />
        </LinkButton>
      </div>
    </section>
  );
}
