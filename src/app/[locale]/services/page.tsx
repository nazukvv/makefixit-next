import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ServiceList } from '@/components/service-list';
import { LeadForm } from '@/components/lead-form';
import { getServiceOptions, getVisibleServices } from '@/lib/queries';
import { pageMetadata } from '@/lib/seo';
import type { Locale } from '@/lib/validation';

// Страница читает базу, поэтому рендерится по запросу, а не на сборке.
// Причина в схеме деплоя: бандл собирается на машине разработчика, и любой
// пререндер зашил бы в HTML содержимое дев-базы, а не боевой. Побочный
// плюс — сборке вообще не нужен доступ к БД, она проходит где угодно.
export const dynamic = 'force-dynamic';


export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.services' });
  return pageMetadata({ locale, path: '/services', title: t('title'), description: t('description') });
}

export default async function ServicesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const l = locale as Locale;

  const t = await getTranslations('services');
  const [services, options] = await Promise.all([getVisibleServices(), getServiceOptions(l)]);

  return (
    <>
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20">
        <h1 className="heading-page">{t('h1')}</h1>
        <p className="mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">{t('lead')}</p>
        <div className="mt-12">
          <ServiceList services={services} locale={l} />
        </div>
      </section>

      <section id="lead" className="scroll-mt-20 border-t border-border bg-muted/30">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
          <h2 className="heading-section">{t('ctaTitle')}</h2>
          <p className="mt-3 text-base text-muted-foreground sm:text-lg">{t('ctaLead')}</p>
          <div className="mt-10"><LeadForm services={options} /></div>
        </div>
      </section>
    </>
  );
}
