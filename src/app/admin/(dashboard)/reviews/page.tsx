import { prisma } from '@/lib/prisma';
import { ReviewRow } from './review-row';
import Link from 'next/link';
import type { ReviewStatus } from '@/generated/prisma/client';

export const dynamic = 'force-dynamic';

const TABS: { key: ReviewStatus | 'ALL'; label: string }[] = [
  { key: 'PENDING', label: 'На модерации' },
  { key: 'APPROVED', label: 'Опубликованы' },
  { key: 'REJECTED', label: 'Отклонены' },
  { key: 'ALL', label: 'Все' },
];

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const active = (TABS.find((t) => t.key === status)?.key ?? 'PENDING') as ReviewStatus | 'ALL';

  const reviews = await prisma.review.findMany({
    where: active === 'ALL' ? {} : { status: active },
    orderBy: { createdAt: 'desc' },
    include: { service: true },
  });

  const counts = await prisma.review.groupBy({ by: ['status'], _count: true });
  const countOf = (k: string) => counts.find((c) => c.status === k)?._count ?? 0;

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Отзывы</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Новый отзыв попадает сюда со статусом «на модерации» и на сайте не виден. Публикуется только после «Одобрить».
      </p>

      <div className="mt-5 flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/reviews?status=${t.key}`}
            className={`rounded-lg border px-3 py-1.5 text-sm ${
              active === t.key ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-accent'
            }`}
          >
            {t.label}
            {t.key !== 'ALL' && <span className="ml-1.5 text-xs text-muted-foreground">{countOf(t.key)}</span>}
          </Link>
        ))}
      </div>

      <div className="mt-5 space-y-3">
        {reviews.length === 0 && (
          <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Здесь пусто.
          </p>
        )}
        {reviews.map((r) => (
          <ReviewRow key={r.id} review={r} serviceTitle={r.service?.titleRu ?? null} />
        ))}
      </div>
    </div>
  );
}
