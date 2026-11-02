'use client';

import { useState, useTransition } from 'react';
import Image from 'next/image';
import { deletePortfolioItem, savePortfolioItem, togglePortfolioVisibility } from '../../actions';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Eye, EyeOff, ExternalLink, ImageOff, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { PortfolioItem } from '@/generated/prisma/client';

const CATEGORY_LABEL: Record<string, string> = {
  PC: 'Компьютеры',
  NETWORK: 'Сеть и интернет',
  WEB: 'Веб и CRM',
};

const selectClass =
  'mt-1.5 h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

function PortfolioForm({ item, onDone }: { item: PortfolioItem | null; onDone: () => void }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Какие из уже загруженных фото оставляем. Снятые уйдут при сохранении.
  const [keep, setKeep] = useState<string[]>(item?.photoUrls ?? []);

  return (
    <form
      action={(formData) =>
        start(async () => {
          formData.set('keepPhotos', keep.join(','));
          const res = await savePortfolioItem(item?.id ?? null, {}, formData);
          if (res.status === 'error') setError('Проверьте заполнение полей: заголовки и описания обязательны на всех трёх языках');
          else onDone();
        })
      }
      className="space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="category">Категория</Label>
          <select id="category" name="category" defaultValue={item?.category ?? 'WEB'} className={selectClass}>
            {Object.entries(CATEGORY_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="sortOrder">Порядок</Label>
          <Input id="sortOrder" name="sortOrder" type="number" defaultValue={item?.sortOrder ?? 0} className="mt-1.5" />
        </div>
        <div className="flex items-end pb-1.5">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="isVisible" defaultChecked={item?.isVisible ?? true} className="size-4" />
            показывать на сайте
          </label>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {(['Ru', 'Cs', 'En'] as const).map((suf) => (
          <div key={suf}>
            <Label htmlFor={`title${suf}`}>Заголовок {suf.toUpperCase()}</Label>
            <Input
              id={`title${suf}`}
              name={`title${suf}`}
              defaultValue={item?.[`title${suf}`] ?? ''}
              required
              className="mt-1.5"
            />
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {(['Ru', 'Cs', 'En'] as const).map((suf) => (
          <div key={suf}>
            <Label htmlFor={`desc${suf}`}>Описание {suf.toUpperCase()}</Label>
            <Textarea
              id={`desc${suf}`}
              name={`desc${suf}`}
              rows={5}
              defaultValue={item?.[`desc${suf}`] ?? ''}
              required
              className="mt-1.5"
            />
          </div>
        ))}
      </div>

      <div>
        <Label htmlFor="liveUrl">Ссылка на сайт</Label>
        <Input
          id="liveUrl"
          name="liveUrl"
          type="url"
          inputMode="url"
          placeholder="https://example.com"
          defaultValue={item?.liveUrl ?? ''}
          className="mt-1.5"
        />
        <p className="mt-1.5 text-xs text-muted-foreground">
          Необязательно. Если заполнить, на карточке появится кнопка «Смотреть сайт».
        </p>
      </div>

      {keep.length > 0 && (
        <div>
          <Label>Загруженные фото</Label>
          <div className="mt-2 flex flex-wrap gap-2">
            {keep.map((url) => (
              <div key={url} className="relative">
                <Image
                  src={url}
                  alt=""
                  width={96}
                  height={96}
                  className="size-24 rounded border border-border object-cover"
                  unoptimized
                />
                <button
                  type="button"
                  aria-label="Убрать фото"
                  onClick={() => setKeep((k) => k.filter((u) => u !== url))}
                  className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full border border-border bg-background shadow-sm hover:bg-destructive/10"
                >
                  <X className="size-3.5 text-destructive" aria-hidden />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <Label htmlFor="photos">Добавить фото</Label>
        <Input
          id="photos"
          name="photos"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic"
          multiple
          className="mt-1.5 file:mr-3 file:text-sm"
        />
        <p className="mt-1.5 text-xs text-muted-foreground">
          До 10 фото на работу, по 5 МБ каждое. Первое станет обложкой карточки.
        </p>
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

export function PortfolioEditor({ items }: { items: PortfolioItem[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [pending, start] = useTransition();

  return (
    <div className="space-y-4">
      {creating ? (
        <Card className="p-5">
          <h2 className="mb-4 font-semibold">Новая работа</h2>
          <PortfolioForm item={null} onDone={() => setCreating(false)} />
        </Card>
      ) : (
        <Button onClick={() => setCreating(true)}>
          <Plus className="size-4" aria-hidden /> Добавить работу
        </Button>
      )}

      {items.length === 0 && !creating && (
        <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          Работ пока нет.
        </p>
      )}

      <div className="space-y-2">
        {items.map((it) =>
          editing === it.id ? (
            <Card key={it.id} className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold">{it.titleRu}</h2>
                <Button variant="ghost" size="icon-sm" onClick={() => setEditing(null)} aria-label="Закрыть">
                  <X className="size-4" aria-hidden />
                </Button>
              </div>
              <PortfolioForm item={it} onDone={() => setEditing(null)} />
            </Card>
          ) : (
            <Card key={it.id} className="flex-row flex-wrap items-center gap-3 p-4">
              {it.photoUrls[0] ? (
                <Image
                  src={it.photoUrls[0]}
                  alt=""
                  width={64}
                  height={64}
                  className="size-16 shrink-0 rounded border border-border object-cover"
                  unoptimized
                />
              ) : (
                <span className="grid size-16 shrink-0 place-items-center rounded border border-dashed border-border text-muted-foreground">
                  <ImageOff className="size-5" aria-hidden />
                </span>
              )}

              <Badge variant="outline" className="shrink-0">
                {CATEGORY_LABEL[it.category]}
              </Badge>

              <div className="min-w-0 flex-1">
                <p className={`font-medium ${it.isVisible ? '' : 'text-muted-foreground line-through'}`}>
                  {it.titleRu}
                </p>
                <p className="text-xs text-muted-foreground">
                  {it.photoUrls.length} фото · порядок {it.sortOrder}
                  {it.liveUrl && (
                    <>
                      {' · '}
                      <a
                        href={it.liveUrl}
                        target="_blank"
                        rel="noopener"
                        className="inline-flex items-center gap-1 hover:text-primary"
                      >
                        сайт <ExternalLink className="size-3" aria-hidden />
                      </a>
                    </>
                  )}
                </p>
              </div>

              <div className="flex shrink-0 gap-1">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={it.isVisible ? 'Скрыть' : 'Показать'}
                  disabled={pending}
                  onClick={() => start(() => void togglePortfolioVisibility(it.id, !it.isVisible))}
                >
                  {it.isVisible ? <Eye className="size-4" aria-hidden /> : <EyeOff className="size-4" aria-hidden />}
                </Button>
                <Button variant="ghost" size="icon-sm" aria-label="Изменить" onClick={() => setEditing(it.id)}>
                  <Pencil className="size-4" aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Удалить"
                  disabled={pending}
                  onClick={() => {
                    if (confirm(`Удалить «${it.titleRu}»?`)) start(() => void deletePortfolioItem(it.id));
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
