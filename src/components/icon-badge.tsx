import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Иконка в акцентной рамке — для карточек услуг и заголовков категорий.
 * Внутри Card рамка усиливается при наведении на саму карточку.
 */
export function IconBadge({ icon: Icon, className }: { icon: LucideIcon; className?: string }) {
  return (
    <span
      className={cn(
        'grid size-11 shrink-0 place-items-center rounded-xl border border-primary/30 bg-primary/10 text-primary',
        'transition-colors duration-200 group-hover/card:border-primary/60 group-hover/card:bg-primary/15',
        className,
      )}
    >
      <Icon className="size-5" aria-hidden />
    </span>
  );
}
