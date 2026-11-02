import { getTranslations } from 'next-intl/server';
import { serviceDesc, serviceTitle, type Service } from '@/lib/queries';
import type { Locale } from '@/lib/validation';
import { formatPrice } from '@/lib/site';
import { Card } from '@/components/ui/card';
import { IconBadge } from '@/components/icon-badge';
import { Cpu, Globe, Wifi } from 'lucide-react';

const ICONS = { PC: Cpu, NETWORK: Wifi, WEB: Globe } as const;
const ORDER = ['PC', 'NETWORK', 'WEB'] as const;

export async function ServiceList({ services, locale }: { services: Service[]; locale: Locale }) {
  const t = await getTranslations('services');
  const tc = await getTranslations('categories');

  if (!services.length) return <p className="text-muted-foreground">{t('empty')}</p>;

  const grouped = ORDER.map((cat) => ({
    cat,
    items: services.filter((s) => s.category === cat),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="space-y-12">
      {grouped.map(({ cat, items }) => {
        const Icon = ICONS[cat];
        return (
          <section key={cat}>
            <h2 className="heading-block flex items-center gap-3.5">
              <IconBadge icon={Icon} />
              {tc(cat)}
            </h2>

            {/* Без подъёма: это длинный список цен, а не отдельная карточка */}
            <Card className="mt-5 divide-y divide-border/70 overflow-hidden rounded-2xl py-0 transition-shadow duration-200 hover:ring-primary/40">
              {items.map((s) => {
                const desc = serviceDesc(s, locale);
                return (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-4 transition-colors duration-200 hover:bg-muted/40 sm:px-5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{serviceTitle(s, locale)}</p>
                      {desc && <p className="mt-0.5 text-sm text-muted-foreground">{desc}</p>}
                    </div>
                    <p className="shrink-0 font-mono text-[15px] font-semibold tabular-nums text-primary">
                      {s.priceIsFrom && <span className="mr-1 font-sans text-xs font-normal text-muted-foreground">{t('from')}</span>}
                      {formatPrice(s.price)} {t('currency')}
                      {s.unit === 'hour' && <span className="text-muted-foreground">{t('perHour')}</span>}
                    </p>
                  </div>
                );
              })}
            </Card>
          </section>
        );
      })}
    </div>
  );
}
