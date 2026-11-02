import { prisma } from '@/lib/prisma';
import { PortfolioEditor } from './portfolio-editor';

export const dynamic = 'force-dynamic';

export default async function AdminPortfolioPage() {
  const items = await prisma.portfolioItem.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
  });

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Портфолио</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Работы показываются на странице /portfolio по возрастанию порядка. Скрытые не видны никому, кроме вас.
        Ссылка на сайт имеет смысл в основном для веб-проектов, но поле доступно всегда.
      </p>

      <div className="mt-6">
        <PortfolioEditor items={items} />
      </div>
    </div>
  );
}
