import { prisma } from '@/lib/prisma';
import { ServiceEditor } from './service-editor';

export const dynamic = 'force-dynamic';

export default async function AdminServicesPage() {
  const services = await prisma.service.findMany({
    orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }],
  });

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Услуги и цены</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Изменения появляются на сайте сразу после сохранения — публичные страницы пересобираются автоматически.
      </p>

      <div className="mt-6">
        <ServiceEditor services={services} />
      </div>
    </div>
  );
}
