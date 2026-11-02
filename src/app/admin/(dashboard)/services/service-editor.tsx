'use client';

import { useState, useTransition } from 'react';
import { deleteService, saveService, toggleServiceVisibility } from '../../actions';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Eye, EyeOff, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { Service } from '@/generated/prisma/client';

const CATEGORY_LABEL: Record<string, string> = {
  PC: 'Компьютеры',
  NETWORK: 'Сеть и интернет',
  WEB: 'Веб и CRM',
};

const selectClass =
  'mt-1.5 h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

function ServiceForm({ service, onDone }: { service: Service | null; onDone: () => void }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      action={(formData) =>
        start(async () => {
          const res = await saveService(service?.id ?? null, {}, formData);
          if (res.status === 'error') setError('Проверьте заполнение полей');
          else onDone();
        })
      }
      className="space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="category">Категория</Label>
          <select id="category" name="category" defaultValue={service?.category ?? 'PC'} className={selectClass}>
            {Object.entries(CATEGORY_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="sortOrder">Порядок</Label>
          <Input id="sortOrder" name="sortOrder" type="number" defaultValue={service?.sortOrder ?? 0} className="mt-1.5" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {(['Ru', 'Cs', 'En'] as const).map((suf) => (
          <div key={suf}>
            <Label htmlFor={`title${suf}`}>Название {suf.toUpperCase()}</Label>
            <Input
              id={`title${suf}`}
              name={`title${suf}`}
              defaultValue={service?.[`title${suf}`] ?? ''}
              required
              className="mt-1.5"
            />
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {(['Ru', 'Cs', 'En'] as const).map((suf) => (
          <div key={suf}>
            <Label htmlFor={`desc${suf}`}>Пояснение {suf.toUpperCase()}</Label>
            <Input
              id={`desc${suf}`}
              name={`desc${suf}`}
              defaultValue={service?.[`desc${suf}`] ?? ''}
              className="mt-1.5"
            />
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="price">Цена, Kč</Label>
          <Input id="price" name="price" type="number" min={0} defaultValue={service?.price ?? 0} required className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="unit">Единица</Label>
          <select id="unit" name="unit" defaultValue={service?.unit ?? ''} className={selectClass}>
            <option value="">за услугу</option>
            <option value="hour">за час</option>
          </select>
        </div>
        <div className="flex items-end gap-4 pb-1.5">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="priceIsFrom" defaultChecked={service?.priceIsFrom ?? true} className="size-4" />
            «от»
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="isVisible" defaultChecked={service?.isVisible ?? true} className="size-4" />
            видна
          </label>
        </div>
      </div>

      {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Сохранить
        </Button>
        <Button type="button" variant="ghost" onClick={onDone} disabled={pending}>
          Отмена
        </Button>
      </div>
    </form>
  );
}

export function ServiceEditor({ services }: { services: Service[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [pending, start] = useTransition();

  return (
    <div className="space-y-4">
      {creating ? (
        <Card className="p-5">
          <h2 className="mb-4 font-semibold">Новая услуга</h2>
          <ServiceForm service={null} onDone={() => setCreating(false)} />
        </Card>
      ) : (
        <Button onClick={() => setCreating(true)}>
          <Plus className="size-4" aria-hidden /> Добавить услугу
        </Button>
      )}

      <div className="space-y-2">
        {services.map((s) =>
          editing === s.id ? (
            <Card key={s.id} className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold">{s.titleRu}</h2>
                <Button variant="ghost" size="icon-sm" onClick={() => setEditing(null)} aria-label="Закрыть">
                  <X className="size-4" aria-hidden />
                </Button>
              </div>
              <ServiceForm service={s} onDone={() => setEditing(null)} />
            </Card>
          ) : (
            <Card key={s.id} className="flex-row flex-wrap items-center gap-3 p-4">
              <Badge variant="outline" className="shrink-0">
                {CATEGORY_LABEL[s.category]}
              </Badge>

              <div className="min-w-0 flex-1">
                <p className={`font-medium ${s.isVisible ? '' : 'text-muted-foreground line-through'}`}>{s.titleRu}</p>
                <p className="text-xs text-muted-foreground">
                  {s.titleCs} · {s.titleEn}
                </p>
              </div>

              <p className="shrink-0 font-mono text-sm font-semibold tabular-nums">
                {s.priceIsFrom && <span className="text-xs font-normal text-muted-foreground">от </span>}
                {s.price} Kč{s.unit === 'hour' && <span className="text-muted-foreground">/час</span>}
              </p>

              <div className="flex shrink-0 gap-1">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={s.isVisible ? 'Скрыть' : 'Показать'}
                  disabled={pending}
                  onClick={() => start(() => void toggleServiceVisibility(s.id, !s.isVisible))}
                >
                  {s.isVisible ? <Eye className="size-4" aria-hidden /> : <EyeOff className="size-4" aria-hidden />}
                </Button>
                <Button variant="ghost" size="icon-sm" aria-label="Изменить" onClick={() => setEditing(s.id)}>
                  <Pencil className="size-4" aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Удалить"
                  disabled={pending}
                  onClick={() => {
                    if (confirm(`Удалить «${s.titleRu}»?`)) start(() => void deleteService(s.id));
                  }}
                >
                  <Trash2 className="size-4 text-destructive" aria-hidden />
                </Button>
              </div>
            </Card>
          ),
        )}
      </div>
    </div>
  );
}
