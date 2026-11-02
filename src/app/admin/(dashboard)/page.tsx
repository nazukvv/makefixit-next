import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { Card } from '@/components/ui/card';

export const dynamic = 'force-dynamic';

export default async function AdminDashboard() {
  const [newLeads, allLeads, pendingReviews, approvedReviews, services, hidden, works, worksHidden] = await Promise.all([
    prisma.lead.count({ where: { status: 'NEW' } }),
    prisma.lead.count(),
    prisma.review.count({ where: { status: 'PENDING' } }),
    prisma.review.count({ where: { status: 'APPROVED' } }),
    prisma.service.count(),
    prisma.service.count({ where: { isVisible: false } }),
    prisma.portfolioItem.count(),
    prisma.portfolioItem.count({ where: { isVisible: false } }),
  ]);

  const tiles = [
    { href: '/admin/leads', label: 'Новые заявки', value: newLeads, hint: `всего ${allLeads}`, accent: newLeads > 0 },
    { href: '/admin/reviews', label: 'Отзывы на модерации', value: pendingReviews, hint: `опубликовано ${approvedReviews}`, accent: pendingReviews > 0 },
    { href: '/admin/services', label: 'Услуг в прайсе', value: services, hint: hidden ? `скрыто ${hidden}` : 'все видны', accent: false },
    { href: '/admin/portfolio', label: 'Работ в портфолио', value: works, hint: worksHidden ? `скрыто ${worksHidden}` : 'все видны', accent: false },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Обзор</h1>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.href} href={t.href}>
            <Card className="gap-1 p-5 transition-colors hover:border-primary/50">
              <p className="text-sm text-muted-foreground">{t.label}</p>
              <p className={`text-3xl font-bold tabular-nums ${t.accent ? 'text-primary' : ''}`}>{t.value}</p>
              <p className="text-xs text-muted-foreground">{t.hint}</p>
            </Card>
          </Link>
        ))}
      </div>

      <p className="mt-8 max-w-2xl text-sm text-muted-foreground">
        Отзывы не появляются на сайте автоматически — каждый нужно одобрить вручную.
        Это последний барьер против спама, поэтому его лучше не отключать.
      </p>
    </div>
  );
}
