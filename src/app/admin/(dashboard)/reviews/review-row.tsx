'use client';

import { useTransition } from 'react';
import Image from 'next/image';
import { deleteReview, setReviewStatus } from '../../actions';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Stars } from '@/components/review-card';
import { AlertTriangle, Check, Loader2, Trash2, X } from 'lucide-react';
import type { Review } from '@/generated/prisma/client';

const STATUS_LABEL = {
  PENDING: { text: 'На модерации', variant: 'secondary' as const },
  APPROVED: { text: 'Опубликован', variant: 'default' as const },
  REJECTED: { text: 'Отклонён', variant: 'outline' as const },
};

export function ReviewRow({ review, serviceTitle }: { review: Review; serviceTitle: string | null }) {
  const [pending, start] = useTransition();
  const badge = STATUS_LABEL[review.status];

  return (
    <Card className={`gap-3 p-4 sm:p-5 ${pending ? 'opacity-60' : ''}`}>
      <div className="flex flex-wrap items-center gap-2.5">
        <Stars value={review.rating} />
        <span className="font-medium">{review.name}</span>
        <span className="font-mono text-xs text-muted-foreground uppercase">{review.locale}</span>
        <Badge variant={badge.variant}>{badge.text}</Badge>
        {review.flagged && (
          <Badge variant="outline" className="gap-1 border-amber-500/50 text-amber-600">
            <AlertTriangle className="size-3" aria-hidden /> похоже на спам
          </Badge>
        )}
        <time className="ml-auto text-xs text-muted-foreground" dateTime={review.createdAt.toISOString()}>
          {new Date(review.createdAt).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}
        </time>
      </div>

      {serviceTitle && <p className="text-sm text-muted-foreground">Услуга: {serviceTitle}</p>}

      <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{review.text}</p>

      {review.photoUrls.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {review.photoUrls.map((url) => (
            <a key={url} href={url} target="_blank" rel="noopener">
              <Image
                src={url}
                alt="Фото к отзыву"
                width={80}
                height={80}
                className="size-20 rounded border border-border object-cover"
                unoptimized
              />
            </a>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {pending && <Loader2 className="size-4 animate-spin self-center text-muted-foreground" aria-hidden />}

        {review.status !== 'APPROVED' && (
          <Button size="sm" disabled={pending} onClick={() => start(() => void setReviewStatus(review.id, 'APPROVED'))}>
            <Check className="size-4" aria-hidden /> Одобрить
          </Button>
        )}
        {review.status !== 'REJECTED' && (
          <Button
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() => start(() => void setReviewStatus(review.id, 'REJECTED'))}
          >
            <X className="size-4" aria-hidden /> Отклонить
          </Button>
        )}
        <Button
          size="sm"
          variant="destructive"
          disabled={pending}
          onClick={() => {
            if (confirm('Удалить отзыв навсегда?')) start(() => void deleteReview(review.id));
          }}
        >
          <Trash2 className="size-4" aria-hidden /> Удалить
        </Button>
      </div>
    </Card>
  );
}
