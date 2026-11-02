import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { LeadForm } from '@/components/lead-form';
import { getServiceOptions } from '@/lib/queries';
import { pageMetadata } from '@/lib/seo';
import { SITE } from '@/lib/site';
import type { Locale } from '@/lib/validation';
import { Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';

// Страница читает базу, поэтому рендерится по запросу, а не на сборке.
// Причина в схеме деплоя: бандл собирается на машине разработчика, и любой
// пререндер зашил бы в HTML содержимое дев-базы, а не боевой. Побочный
// плюс — сборке вообще не нужен доступ к БД, она проходит где угодно.
export const dynamic = 'force-dynamic';


export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.contacts' });
  return pageMetadata({ locale, path: '/contacts', title: t('title'), description: t('description') });
}

export default async function ContactsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations('contacts');
  const tl = await getTranslations('lead');
  const options = await getServiceOptions(locale as Locale);

  const rows = [
    { icon: Send, label: t('telegram'), value: `@${SITE.telegram}`, href: SITE.telegramUrl, external: true },
    { icon: MessageCircle, label: t('whatsapp'), value: SITE.phone, href: SITE.whatsappUrl, external: true },
    { icon: Phone, label: t('phone'), value: SITE.phone, href: SITE.phoneHref, external: false },
    { icon: Mail, label: t('email'), value: SITE.email, href: `mailto:${SITE.email}`, external: false },
  ];

  return (
    <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
      <h1 className="heading-page">{t('h1')}</h1>
      <p className="mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">{t('lead')}</p>

      <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_1.3fr] lg:items-start">
        <div className="space-y-3">
          {rows.map(({ icon: Icon, label, value, href, external }) => (
            <a
              key={label}
              href={href}
              {...(external ? { target: '_blank', rel: 'noopener' } : {})}
              className="flex items-center gap-3.5 rounded-xl border border-border bg-card px-4 py-3.5 transition-colors duration-200 hover:border-primary/50 hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <Icon className="size-5 shrink-0 text-primary" aria-hidden />
              <span className="min-w-0">
                <span className="block text-xs text-muted-foreground">{label}</span>
                <span className="block font-medium break-words">{value}</span>
              </span>
            </a>
          ))}

          <div className="flex items-center gap-3.5 rounded-xl border border-border px-4 py-3.5">
            <MapPin className="size-5 shrink-0 text-primary" aria-hidden />
            <span>
              <span className="block text-xs text-muted-foreground">{t('area')}</span>
              <span className="block font-medium">{t('areaValue')}</span>
            </span>
          </div>
        </div>

        <div id="lead" className="scroll-mt-20 rounded-2xl border border-border bg-card p-5 sm:p-8">
          <h2 className="heading-block">{tl('title')}</h2>
          <div className="mt-6">
            <LeadForm services={options} />
          </div>
        </div>
      </div>
    </section>
  );
}
