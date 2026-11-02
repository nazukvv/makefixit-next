'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { LocaleSwitcher } from './locale-switcher';
import { ThemeToggle } from './theme-toggle';
import { LinkButton } from '@/components/ui/link-button';
import { useScrolled } from '@/hooks/use-scrolled';
import { cn } from '@/lib/utils';
import { SITE } from '@/lib/site';
import { Menu, X } from 'lucide-react';

const LINKS = [
  { href: '/services', key: 'services' },
  { href: '/portfolio', key: 'portfolio' },
  { href: '/reviews', key: 'reviews' },
  { href: '/about', key: 'about' },
  { href: '/contacts', key: 'contacts' },
] as const;

export function SiteHeader() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const scrolled = useScrolled();

  // Пока открыто мобильное меню, страница под ним не должна прокручиваться.
  // Прежнее значение возвращаем и при закрытии, и при размонтировании.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <header
      className={cn(
        'sticky top-0 z-50 border-b bg-background/85 backdrop-blur transition-[background-color,border-color,box-shadow] duration-300 supports-[backdrop-filter]:bg-background/70',
        // На самом верху шапка почти сливается со страницей, при скролле —
        // отделяется тенью и более заметной границей
        scrolled
          ? 'border-border shadow-sm supports-[backdrop-filter]:bg-background/80'
          : 'border-border/60 shadow-none',
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" onClick={() => setOpen(false)}>
          {/* alt пустой: рядом стоит то же название текстом, дублировать его
              для программ чтения с экрана не нужно */}
          <Image
            src="/logo-mfit.png"
            alt=""
            width={220}
            height={186}
            priority
            className="logo-intro h-9 w-auto"
          />
          <span className="leading-tight">
            <span className="block text-[15px] font-bold tracking-tight">
              {/* На узких экранах полное имя вытесняет переключатель языка */}
              <span className="sm:hidden">{SITE.shortName}</span>
              <span className="hidden sm:inline">{t('brand')}</span>
            </span>
            <span className="hidden text-[11px] text-muted-foreground sm:block">{t('brandSub')}</span>
          </span>
        </Link>

        <nav className="ml-auto hidden items-center gap-0.5 lg:flex">
          {LINKS.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative rounded-md px-3 py-2 text-sm font-medium transition-colors duration-200 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
                  active ? 'text-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                {t(l.key)}
                {/* Подчёркивание активного пункта: всегда в разметке, меняется
                    только масштаб — поэтому появляется и уходит плавно */}
                <span
                  aria-hidden
                  className={cn(
                    'absolute inset-x-3 -bottom-px h-0.5 origin-left rounded-full bg-primary transition-transform duration-300 ease-out',
                    'motion-reduce:transition-none',
                    active ? 'scale-x-100' : 'scale-x-0',
                  )}
                />
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 lg:ml-3 lg:gap-2">
          <LocaleSwitcher />
          <ThemeToggle className="hidden sm:inline-flex" />

          <span aria-hidden className="hidden h-5 w-px bg-border sm:block" />

          {/* В диапазоне lg–xl меню уже развёрнуто и занимает всю середину —
              кнопка там не помещается и ломала бы строку переносом */}
          <LinkButton href="/contacts#lead" size="sm" className="hidden sm:inline-flex lg:hidden xl:inline-flex">
            {t('cta')}
          </LinkButton>

          <button
            type="button"
            className="relative grid size-10 shrink-0 place-items-center rounded-lg border border-border transition-colors duration-200 hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none lg:hidden"
            aria-label={t('menu')}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            {/* Обе иконки в разметке, меняются поворотом и прозрачностью —
                мгновенная подмена выглядела дёрганой */}
            <Menu
              className={cn(
                'absolute size-5 transition-all duration-300 motion-reduce:transition-none',
                open ? 'scale-75 rotate-90 opacity-0' : 'scale-100 rotate-0 opacity-100',
              )}
              aria-hidden
            />
            <X
              className={cn(
                'absolute size-5 transition-all duration-300 motion-reduce:transition-none',
                open ? 'scale-100 rotate-0 opacity-100' : 'scale-75 -rotate-90 opacity-0',
              )}
              aria-hidden
            />
          </button>
        </div>
      </div>

      {/* Меню всегда в разметке: анимируем grid-template-rows от 0fr к 1fr,
          поэтому оно плавно и раскрывается, и схлопывается. При условном
          рендере закрытие происходило бы мгновенно.
          invisible в закрытом состоянии убирает ссылки из обхода по Tab. */}
      <div
        id="mobile-menu"
        className={cn(
          'grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-out lg:hidden',
          'motion-reduce:transition-none',
          open ? 'visible grid-rows-[1fr] opacity-100' : 'invisible grid-rows-[0fr] opacity-0',
        )}
      >
        <nav className="min-h-0 overflow-hidden border-t border-border bg-background">
          {LINKS.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center border-b border-border/60 px-5 py-3.5 text-base transition-colors duration-200 hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
                  active && 'border-l-2 border-l-primary bg-accent/60 font-medium text-foreground',
                )}
              >
                {t(l.key)}
              </Link>
            );
          })}
          <div className="flex items-center justify-between gap-3 border-b border-border/60 px-5 py-3 sm:hidden">
            <span className="text-sm text-muted-foreground">{t('theme.label')}</span>
            <ThemeToggle />
          </div>

          <div className="p-4">
            <LinkButton href="/contacts#lead" size="lg" className="w-full" onClick={() => setOpen(false)}>
              {t('cta')}
            </LinkButton>
          </div>
        </nav>
      </div>
    </header>
  );
}
