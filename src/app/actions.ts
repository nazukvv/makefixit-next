'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { putFiles } from '@/lib/storage';
import { notifyNewLead, notifyNewReview } from '@/lib/mail';
import {
  checkRateLimit,
  clientIp,
  isBotFilled,
  looksLikeSpam,
  verifyTurnstile,
} from '@/lib/antispam';
import { fieldErrors, leadSchema, parseForm, reviewSchema } from '@/lib/validation';
import type { FormState } from '@/lib/form-state';


/* ============================================================
   Заявка
   ============================================================ */
export async function submitLead(_prev: FormState, form: FormData): Promise<FormState> {
  // 1. Ловушка. Боту отвечаем «успехом», чтобы он не подбирал обход.
  if (isBotFilled(form)) return { status: 'ok' };

  const h = await headers();
  const ip = clientIp(h);

  // 2. Лимит по IP
  if (!(await checkRateLimit('lead', ip))) return { status: 'error', message: 'rateLimit' };

  // 3. Turnstile
  const token = form.get('cf-turnstile-response');
  if (!(await verifyTurnstile(typeof token === 'string' ? token : null, ip))) {
    return { status: 'error', message: 'captcha' };
  }

  // 4. Валидация на сервере
  const parsed = parseForm(leadSchema, form);
  if (!parsed.success) return { status: 'error', errors: fieldErrors(parsed.error) };
  const data = parsed.data;

  try {
    const photoUrls = await putFiles(form.getAll('photos') as File[], 'leads');

    const service = data.serviceId
      ? await prisma.service.findUnique({ where: { id: data.serviceId } })
      : null;

    const lead = await prisma.lead.create({
      data: {
        name: data.name,
        contact: data.contact,
        message: data.message,
        locale: data.locale,
        serviceId: service?.id ?? null,
        photoUrls,
      },
    });

    // Письмо не в критическом пути: заявка уже сохранена
    await notifyNewLead({
      id: lead.id,
      name: lead.name,
      contact: lead.contact,
      message: lead.message,
      serviceTitle: service?.titleRu ?? null,
      photoCount: photoUrls.length,
      locale: lead.locale,
    });

    revalidatePath('/admin/leads');
    return { status: 'ok' };
  } catch (err) {
    console.error('[lead] не удалось сохранить:', err);
    return { status: 'error', message: 'generic' };
  }
}

/* ============================================================
   Отзыв — всегда уходит на модерацию
   ============================================================ */
export async function submitReview(_prev: FormState, form: FormData): Promise<FormState> {
  if (isBotFilled(form)) return { status: 'ok' };

  const h = await headers();
  const ip = clientIp(h);

  if (!(await checkRateLimit('review', ip))) return { status: 'error', message: 'rateLimit' };

  const token = form.get('cf-turnstile-response');
  if (!(await verifyTurnstile(typeof token === 'string' ? token : null, ip))) {
    return { status: 'error', message: 'captcha' };
  }

  const parsed = parseForm(reviewSchema, form);
  if (!parsed.success) return { status: 'error', errors: fieldErrors(parsed.error) };
  const data = parsed.data;

  try {
    const photoUrls = await putFiles(form.getAll('photos') as File[], 'reviews');

    await prisma.review.create({
      data: {
        name: data.name,
        rating: data.rating,
        text: data.text,
        locale: data.locale,
        serviceId: data.serviceId || null,
        photoUrls,
        // Ключевой момент: статус всегда PENDING, опубликовать может только человек
        status: 'PENDING',
        flagged: looksLikeSpam(data.text),
      },
    });

    await notifyNewReview({ name: data.name, rating: data.rating, text: data.text, locale: data.locale });

    revalidatePath('/admin/reviews');
    return { status: 'ok' };
  } catch (err) {
    console.error('[review] не удалось сохранить:', err);
    return { status: 'error', message: 'generic' };
  }
}

