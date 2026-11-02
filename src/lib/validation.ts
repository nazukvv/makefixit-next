// ============================================================
//  Схемы Zod. Валидация выполняется на сервере — клиентским
//  проверкам не доверяем, они только для удобства пользователя.
// ============================================================

import { z } from 'zod';

export const LOCALES = ['ru', 'cs', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

const trimmed = (min: number, max: number) => z.string().trim().min(min).max(max);

/* ---------------- заявка ---------------- */

export const leadSchema = z.object({
  name: trimmed(2, 80),
  // Телефон / Telegram / WhatsApp — принимаем любой, но не пустой
  contact: trimmed(3, 120),
  serviceId: z.string().trim().max(40).optional().or(z.literal('')),
  message: trimmed(10, 4000),
  locale: z.enum(LOCALES),
  // Согласие на обработку персональных данных: без него отправлять нельзя
  consent: z.literal(true, { message: 'consent_required' }),
});

export type LeadInput = z.infer<typeof leadSchema>;

/* ---------------- отзыв ---------------- */

export const reviewSchema = z.object({
  name: trimmed(2, 60),
  rating: z.coerce.number().int().min(1).max(5),
  text: trimmed(10, 2000),
  serviceId: z.string().trim().max(40).optional().or(z.literal('')),
  locale: z.enum(LOCALES),
  consent: z.literal(true, { message: 'consent_required' }),
});

export type ReviewInput = z.infer<typeof reviewSchema>;

/* ---------------- админка: услуга ---------------- */

export const serviceSchema = z.object({
  category: z.enum(['PC', 'NETWORK', 'WEB']),
  titleRu: trimmed(2, 120),
  titleCs: trimmed(2, 120),
  titleEn: trimmed(2, 120),
  descRu: z.string().trim().max(600).optional().or(z.literal('')),
  descCs: z.string().trim().max(600).optional().or(z.literal('')),
  descEn: z.string().trim().max(600).optional().or(z.literal('')),
  price: z.coerce.number().int().min(0).max(10_000_000),
  priceIsFrom: z.coerce.boolean(),
  unit: z.enum(['', 'hour']).optional(),
  sortOrder: z.coerce.number().int().min(0).max(9999),
  isVisible: z.coerce.boolean(),
});

/** Достаёт из FormData данные под схему и отдаёт понятные ошибки по полям. */
export function parseForm<T extends z.ZodTypeAny>(schema: T, form: FormData) {
  const raw: Record<string, unknown> = {};
  for (const [k, v] of form.entries()) {
    if (v instanceof File) continue;
    raw[k] = v;
  }
  // Чекбоксы приходят как 'on' либо отсутствуют
  if ('consent' in raw) raw.consent = raw.consent === 'on' || raw.consent === 'true';
  if ('isVisible' in raw) raw.isVisible = raw.isVisible === 'on' || raw.isVisible === 'true';
  if ('priceIsFrom' in raw) raw.priceIsFrom = raw.priceIsFrom === 'on' || raw.priceIsFrom === 'true';

  return schema.safeParse(raw) as z.ZodSafeParseResult<z.infer<T>>;
}

/** Плоская карта «поле → код ошибки» для показа под инпутами. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/* ---------------- админка: работа в портфолио ---------------- */

export const portfolioSchema = z.object({
  category: z.enum(['PC', 'NETWORK', 'WEB']),
  titleRu: trimmed(2, 140),
  titleCs: trimmed(2, 140),
  titleEn: trimmed(2, 140),
  descRu: trimmed(10, 4000),
  descCs: trimmed(10, 4000),
  descEn: trimmed(10, 4000),
  // Поле есть всегда, но обязательным не делаем: у ремонтных кейсов сайта нет
  liveUrl: z
    .union([z.string().trim().url().max(500), z.literal('')])
    .optional(),
  sortOrder: z.coerce.number().int().min(0).max(9999),
  isVisible: z.coerce.boolean(),
  /// Список уже загруженных фото, которые владелец решил оставить
  keepPhotos: z.string().optional(),
});
