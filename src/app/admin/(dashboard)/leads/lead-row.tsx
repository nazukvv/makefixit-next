'use client';

import { useState, useTransition } from 'react';
import Image from 'next/image';
import { saveLeadNote, setLeadStatus } from '../../actions';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Check, Loader2, PlayCircle, Save } from 'lucide-react';
import type { Lead } from '@/generated/prisma/client';

const STATUS = {
  NEW: { text: 'Новая', variant: 'default' as const },
  IN_PROGRESS: { text: 'В работе', variant: 'secondary' as const },
  DONE: { text: 'Закрыта', variant: 'outline' as const },
};

export function LeadRow({ lead, serviceTitle }: { lead: Lead; serviceTitle: string | null }) {
  const [pending, start] = useTransition();
  const [note, setNote] = useState(lead.note ?? '');
  const badge = STATUS[lead.status];

  return (
    <Card className={`gap-3 p-4 sm:p-5 ${pending ? 'opacity-60' : ''}`}>
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="font-medium">{lead.name}</span>
        <Badge variant={badge.variant}>{badge.text}</Badge>
        <span className="font-mono text-xs text-muted-foreground uppercase">{lead.locale}</span>
        <time className="ml-auto text-xs text-muted-foreground" dateTime={lead.createdAt.toISOString()}>
          {new Date(lead.createdAt).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}
        </time>
      </div>

      <p className="text-sm">
        <span className="text-muted-foreground">Контакт: </span>
        <span className="font-medium break-words">{lead.contact}</span>
      </p>
      {serviceTitle && (
        <p className="text-sm">
          <span className="text-muted-foreground">Услуга: </span>
          {serviceTitle}
        </p>
      )}

      <p className="rounded-md bg-muted/50 p-3 text-[15px] leading-relaxed whitespace-pre-wrap">{lead.message}</p>

      {lead.photoUrls.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {lead.photoUrls.map((url) => (
            <a key={url} href={url} target="_blank" rel="noopener">
              <Image
                src={url}
                alt="Фото к заявке"
                width={88}
                height={88}
                className="size-22 rounded border border-border object-cover"
                unoptimized
              />
            </a>
          ))}
        </div>
      )}

      <div>
        <label className="text-xs text-muted-foreground" htmlFor={`note-${lead.id}`}>
          Внутренняя заметка — клиент её не видит
        </label>
        <Textarea
          id={`note-${lead.id}`}
          value={note}
          rows={2}
          onChange={(e) => setNote(e.target.value)}
          className="mt-1"
        />
        <Button
          size="sm"
          variant="outline"
          className="mt-2"
          disabled={pending || note === (lead.note ?? '')}
          onClick={() => start(() => void saveLeadNote(lead.id, note))}
        >
          <Save className="size-4" aria-hidden /> Сохранить заметку
        </Button>
      </div>

      <div className="flex flex-wrap gap-2 border-t border-border pt-3">
        {pending && <Loader2 className="size-4 animate-spin self-center text-muted-foreground" aria-hidden />}
        {lead.status !== 'IN_PROGRESS' && (
          <Button size="sm" variant="secondary" disabled={pending} onClick={() => start(() => void setLeadStatus(lead.id, 'IN_PROGRESS'))}>
            <PlayCircle className="size-4" aria-hidden /> В работу
          </Button>
        )}
        {lead.status !== 'DONE' && (
          <Button size="sm" disabled={pending} onClick={() => start(() => void setLeadStatus(lead.id, 'DONE'))}>
            <Check className="size-4" aria-hidden /> Закрыть
          </Button>
        )}
      </div>
    </Card>
  );
}
