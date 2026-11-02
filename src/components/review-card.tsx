import { Star } from 'lucide-react';
import { CARD_HOVER, cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import type { Review } from '@/lib/queries';
import Image from 'next/image';

const LOCALE_TAG: Record<string, string> = { ru: 'RU', cs: 'CZ', en: 'EN' };
const DATE_LOCALE: Record<string, string> = { ru: 'ru-RU', cs: 'cs-CZ', en: 'en-GB' };

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn('inline-flex gap-0.5', className)} role="img" aria-label={`${value}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={cn('size-4', i <= value ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30')}
          aria-hidden
        />
      ))}
    </span>
  );
}

export function ReviewCard({ review, locale, photoAlt }: { review: Review; locale: string; photoAlt: string }) {
  const date = new Date(review.createdAt).toLocaleDateString(DATE_LOCALE[locale] ?? 'ru-RU', {
    year: 'numeric',
    month: 'long',
  });

  return (
    <Card className={cn('gap-3 rounded-2xl p-6', CARD_HOVER)}>
      <div className="flex items-center justify-between gap-3">
        <Stars value={review.rating} />
        {/* Отзывы не переводим — помечаем язык оригинала */}
        <span className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] tracking-wide text-muted-foreground">
          {LOCALE_TAG[review.locale] ?? review.locale.toUpperCase()}
        </span>
      </div>

      <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{review.text}</p>

      {review.photoUrls.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {review.photoUrls.map((url) => (
            <Image
              key={url}
              src={url}
              alt={photoAlt}
              width={96}
              height={96}
              className="size-24 rounded-md border border-border object-cover"
              unoptimized
            />
          ))}
        </div>
      )}

      <div className="flex items-baseline gap-2 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{review.name}</span>
        <time dateTime={review.createdAt.toISOString()}>{date}</time>
      </div>
    </Card>
  );
}
