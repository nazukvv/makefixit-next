import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { logoutAction } from '../actions';
import { prisma } from '@/lib/prisma';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Images, LayoutDashboard, ListOrdered, LogOut, MessageSquare, Star } from 'lucide-react';

const NAV = [
  { href: '/admin', label: 'Обзор', icon: LayoutDashboard },
  { href: '/admin/services', label: 'Услуги', icon: ListOrdered },
  { href: '/admin/portfolio', label: 'Портфолио', icon: Images },
  { href: '/admin/reviews', label: 'Отзывы', icon: Star, badge: 'reviews' },
  { href: '/admin/leads', label: 'Заявки', icon: MessageSquare, badge: 'leads' },
] as const;

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Единственная точка защиты закрытой части.
  // Проверка в layout, а не в proxy: там нет доступа к сессии из БД.
  const session = await auth();
  if (!session?.user) redirect('/admin/login');

  const [pendingReviews, newLeads] = await Promise.all([
    prisma.review.count({ where: { status: 'PENDING' } }),
    prisma.lead.count({ where: { status: 'NEW' } }),
  ]);
  const counts: Record<string, number> = { reviews: pendingReviews, leads: newLeads };

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col">
      <header className="flex flex-wrap items-center gap-3 border-b border-border bg-background px-4 py-3 sm:px-6">
        <Link href="/admin" className="font-semibold">
          MakeFixIt
        </Link>
        <span className="text-sm text-muted-foreground">{session.user.email}</span>

        <form action={logoutAction} className="ml-auto">
          <Button type="submit" variant="ghost" size="sm">
            <LogOut className="size-4" aria-hidden /> Выйти
          </Button>
        </form>
      </header>

      <div className="flex flex-1 flex-col md:flex-row">
        <nav className="flex gap-1 overflow-x-auto border-b border-border bg-background p-2 md:w-56 md:shrink-0 md:flex-col md:border-r md:border-b-0 md:p-3">
          {NAV.map(({ href, label, icon: Icon, ...rest }) => {
            const badge = 'badge' in rest ? counts[rest.badge as string] : 0;
            return (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm whitespace-nowrap hover:bg-accent"
              >
                <Icon className="size-4 text-muted-foreground" aria-hidden />
                {label}
                {badge > 0 && (
                  <Badge variant="secondary" className="ml-auto">
                    {badge}
                  </Badge>
                )}
              </Link>
            );
          })}
        </nav>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
