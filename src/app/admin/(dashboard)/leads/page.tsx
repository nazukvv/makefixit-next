import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { LeadRow } from './lead-row';
import type { LeadStatus } from '@/generated/prisma/client';

export const dynamic = 'force-dynamic';

const TABS: { key: LeadStatus | 'ALL'; label: string }[] = [
  { key: 'NEW', label: 'Новые' },
  { key: 'IN_PROGRESS', label: 'В работе' },
  { key: 'DONE', label: 'Закрыты' },
  { key: 'ALL', label: 'Все' },
];

export default async function AdminLeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const active = (TABS.find((t) => t.key === status)?.key ?? 'NEW') as LeadStatus | 'ALL';

  const leads = await prisma.lead.findMany({
    where: active === 'ALL' ? {} : { status: active },
    orderBy: { createdAt: 'desc' },
    include: { service: true },
  });

  const counts = await prisma.lead.groupBy({ by: ['status'], _count: true });
  const countOf = (k: string) => counts.find((c) => c.status === k)?._count ?? 0;

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Заявки</h1>

      <div className="mt-5 flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/leads?status=${t.key}`}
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
        {leads.length === 0 && (
          <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Здесь пусто.
          </p>
        )}
        {leads.map((l) => (
          <LeadRow key={l.id} lead={l} serviceTitle={l.service?.titleRu ?? null} />
        ))}
      </div>
    </div>
  );
}
