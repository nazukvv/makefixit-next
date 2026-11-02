// ============================================================
//  Антиспам: четыре независимых слоя
//    1. honeypot — скрытое поле, заполняют только боты
//    2. Turnstile — серверная проверка токена
//    3. rate limit по IP — счётчик в Postgres, отдельный Redis не нужен
//    4. эвристики текста — не блокируют, а помечают flagged для модерации
//  Пятый и главный слой — ручная модерация отзывов — в самой модели данных.
// ============================================================

import { prisma } from './prisma';

/* ---------------- 1. honeypot ---------------- */

export { HONEYPOT_FIELD } from './constants';
import { HONEYPOT_FIELD } from './constants';

export const isBotFilled = (form: FormData) => {
  const v = form.get(HONEYPOT_FIELD);
  return typeof v === 'string' && v.trim().length > 0;
};

/* ---------------- 2. Turnstile ---------------- */

const TURNSTILE_SECRET = process.env.TURNSTILE_SECRET_KEY;

/** Ключи не заданы (локальная разработка) — проверку пропускаем. */
export const turnstileConfigured = () => Boolean(process.env.TURNSTILE_SITE_KEY && TURNSTILE_SECRET);

export async function verifyTurnstile(token: string | null, ip: string): Promise<boolean> {
  if (!turnstileConfigured()) return true;
  if (!token) return false;

  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: TURNSTILE_SECRET, response: token, remoteip: ip }),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    // Cloudflare недоступен — не запираем форму навсегда, но и не пускаем
    // молча: решение принимает вызывающий код, здесь просто честный false.
    return false;
  }
}

/* ---------------- 3. rate limit ---------------- */

const WINDOW_MS = 10 * 60 * 1000; // 10 минут
const MAX_HITS = 3;

export function clientIp(headers: Headers): string {
  // Render проксирует запросы, поэтому реальный адрес — в X-Forwarded-For
  const fwd = headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return headers.get('x-real-ip') ?? 'unknown';
}

/** true — можно продолжать, false — лимит исчерпан. */
export async function checkRateLimit(action: string, ip: string): Promise<boolean> {
  const key = `${action}:${ip}`;
  const now = new Date();

  const existing = await prisma.rateLimit.findUnique({ where: { key } });

  if (!existing || now.getTime() - existing.windowStart.getTime() > WINDOW_MS) {
    await prisma.rateLimit.upsert({
      where: { key },
      create: { key, count: 1, windowStart: now },
      update: { count: 1, windowStart: now },
    });
    return true;
  }

  if (existing.count >= MAX_HITS) return false;

  await prisma.rateLimit.update({ where: { key }, data: { count: { increment: 1 } } });
  return true;
}

/* ---------------- 4. эвристики текста ---------------- */

const URL_RE = /https?:\/\/|www\.[a-z0-9-]+\.[a-z]{2,}/gi;

/**
 * Не отклоняет, а помечает. Ложное срабатывание не должно стоить
 * настоящему клиенту отзыва — последнее слово всегда за модератором.
 */
export function looksLikeSpam(text: string): boolean {
  const links = text.match(URL_RE)?.length ?? 0;
  if (links >= 2) return true;

  // Сплошной капс длиннее короткого выкрика
  const letters = text.replace(/[^A-Za-zА-Яа-яЁёÁ-Žá-ž]/g, '');
  if (letters.length > 40 && letters === letters.toUpperCase()) return true;

  return false;
}
