import type { ComponentProps } from 'react';
import type { VariantProps } from 'class-variance-authority';
import { buttonVariants } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

/**
 * Ссылка, оформленная как кнопка.
 * В этой версии shadcn Button построен на Base UI, где нет asChild —
 * поэтому не оборачиваем Link в Button, а вешаем на него те же классы.
 * Используется только на публичном сайте, отсюда пилюля по умолчанию.
 */
export function LinkButton({
  className,
  variant,
  size,
  shape = 'pill',
  ...props
}: ComponentProps<typeof Link> & VariantProps<typeof buttonVariants>) {
  return <Link className={cn(buttonVariants({ variant, size, shape }), className)} {...props} />;
}
