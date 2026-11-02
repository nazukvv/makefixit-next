import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { SITE } from '@/lib/site';
import { Mail, Phone, Send } from 'lucide-react';

export async function SiteFooter() {
  const t = await getTranslations('nav');
  const tc = await getTranslations('contacts');
  const tp = await getTranslations('privacy');
  const tf = await getTranslations('footer');

  return (
    <footer className="mt-20 border-t border-border bg-muted/30">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2.5">
            <Image src="/logo-mfit.png" alt="" width={220} height={186} className="h-8 w-auto" />
            <p className="text-[15px] font-bold">{t('brand')}</p>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{tc('areaValue')}</p>
        </div>

        <div className="space-y-2 text-sm">
          <a href={SITE.phoneHref} className="flex items-center gap-2 rounded-sm transition-colors duration-200 hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
            <Phone className="size-4 text-muted-foreground" aria-hidden />
            {SITE.phone}
          </a>
          <a href={`mailto:${SITE.email}`} className="flex items-center gap-2 rounded-sm transition-colors duration-200 hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
            <Mail className="size-4 text-muted-foreground" aria-hidden />
            {SITE.email}
          </a>
          <a
            href={SITE.telegramUrl}
            target="_blank"
            rel="noopener"
            className="flex items-center gap-2 rounded-sm transition-colors duration-200 hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Send className="size-4 text-muted-foreground" aria-hidden />
            @{SITE.telegram}
          </a>
        </div>

        <nav className="space-y-2 text-sm">
          <Link href="/services" className="block rounded-sm text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
            {t('services')}
          </Link>
          <Link href="/portfolio" className="block rounded-sm text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
            {t('portfolio')}
          </Link>
          <Link href="/reviews" className="block rounded-sm text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
            {t('reviews')}
          </Link>
          <Link href="/privacy" className="block rounded-sm text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
            {tp('h1')}
          </Link>
        </nav>
      </div>

      <div className="border-t border-border/60 px-4 py-5 sm:px-6">
        <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-xs text-muted-foreground">
          <span>
            © {new Date().getFullYear()} {t('brand')} · Praha
          </span>
          <span aria-hidden className="text-border">
            |
          </span>
          <span>
            {tf('ico')}: {SITE.ico}
          </span>
        </p>
      </div>
    </footer>
  );
}
