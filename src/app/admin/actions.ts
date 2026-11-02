'use server';

import { revalidatePath } from 'next/cache';
import { auth, signIn, signOut } from '@/auth';
import { prisma } from '@/lib/prisma';
import { fieldErrors, parseForm, portfolioSchema, serviceSchema } from '@/lib/validation';
import { MAX_FILES_ADMIN, putFiles } from '@/lib/storage';
import type { LeadStatus, ReviewStatus } from '@/generated/prisma/client';

/** Каждое действие админки проходит через эту проверку. */
async function requireAdmin() {
  const session = await auth();
  if (!session?.user) throw new Error('unauthorized');
  return session;
}

/** Публичные страницы кешируются — после правок их надо пересобрать. */
function revalidatePublic() {
  for (const locale of ['ru', 'cs', 'en']) {
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/services`);
    revalidatePath(`/${locale}/reviews`);
    revalidatePath(`/${locale}/about`);
    revalidatePath(`/${locale}/portfolio`);
  }
}

/* ---------------- вход и выход ---------------- */

export type LoginState = { error?: string };

export async function loginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  try {
    await signIn('credentials', {
      email: String(form.get('email') ?? ''),
      password: String(form.get('password') ?? ''),
      redirectTo: '/admin',
    });
    return {};
  } catch (err) {
    // signIn бросает специальный redirect-объект при успехе — его пробрасываем дальше
    if (err && typeof err === 'object' && 'digest' in err && String(err.digest).startsWith('NEXT_REDIRECT')) {
      throw err;
    }
    return { error: 'Неверный email или пароль' };
  }
}

export async function logoutAction() {
  await signOut({ redirectTo: '/admin/login' });
}

/* ---------------- услуги ---------------- */

export type ServiceState = { status?: 'ok' | 'error'; errors?: Record<string, string> };

export async function saveService(id: string | null, _prev: ServiceState, form: FormData): Promise<ServiceState> {
  await requireAdmin();

  const parsed = parseForm(serviceSchema, form);
  if (!parsed.success) return { status: 'error', errors: fieldErrors(parsed.error) };

  const d = parsed.data;
  const data = {
    category: d.category,
    titleRu: d.titleRu,
    titleCs: d.titleCs,
    titleEn: d.titleEn,
    descRu: d.descRu || null,
    descCs: d.descCs || null,
    descEn: d.descEn || null,
    price: d.price,
    priceIsFrom: d.priceIsFrom,
    unit: d.unit || null,
    sortOrder: d.sortOrder,
    isVisible: d.isVisible,
  };

  if (id) await prisma.service.update({ where: { id }, data });
  else await prisma.service.create({ data });

  revalidatePath('/admin/services');
  revalidatePublic();
  return { status: 'ok' };
}

export async function deleteService(id: string) {
  await requireAdmin();
  await prisma.service.delete({ where: { id } });
  revalidatePath('/admin/services');
  revalidatePublic();
}

export async function toggleServiceVisibility(id: string, isVisible: boolean) {
  await requireAdmin();
  await prisma.service.update({ where: { id }, data: { isVisible } });
  revalidatePath('/admin/services');
  revalidatePublic();
}

/* ---------------- отзывы ---------------- */

export async function setReviewStatus(id: string, status: ReviewStatus) {
  await requireAdmin();
  await prisma.review.update({ where: { id }, data: { status } });
  revalidatePath('/admin/reviews');
  revalidatePublic();
}

export async function deleteReview(id: string) {
  await requireAdmin();
  await prisma.review.delete({ where: { id } });
  revalidatePath('/admin/reviews');
  revalidatePublic();
}

/* ---------------- заявки ---------------- */

export async function setLeadStatus(id: string, status: LeadStatus) {
  await requireAdmin();
  await prisma.lead.update({ where: { id }, data: { status } });
  revalidatePath('/admin/leads');
}

export async function saveLeadNote(id: string, note: string) {
  await requireAdmin();
  await prisma.lead.update({ where: { id }, data: { note: note.trim() || null } });
  revalidatePath('/admin/leads');
}

/* ---------------- текстовые блоки ---------------- */

export async function saveContentBlock(key: string, values: { ru: string; cs: string; en: string }) {
  await requireAdmin();
  await prisma.contentBlock.upsert({
    where: { key },
    create: { key, valueRu: values.ru, valueCs: values.cs, valueEn: values.en },
    update: { valueRu: values.ru, valueCs: values.cs, valueEn: values.en },
  });
  revalidatePath('/admin/content');
  revalidatePublic();
}

/* ---------------- портфолио ---------------- */

export type PortfolioState = { status?: 'ok' | 'error'; errors?: Record<string, string> };

export async function savePortfolioItem(
  id: string | null,
  _prev: PortfolioState,
  form: FormData,
): Promise<PortfolioState> {
  await requireAdmin();

  const parsed = parseForm(portfolioSchema, form);
  if (!parsed.success) return { status: 'error', errors: fieldErrors(parsed.error) };
  const d = parsed.data;

  // Уже загруженные фото, которые владелец не снял галочкой, плюс новые.
  // Лимит здесь выше публичного: на один кейс нужно больше кадров.
  const kept = (d.keepPhotos || '').split(',').map((s) => s.trim()).filter(Boolean);
  const uploaded = await putFiles(form.getAll('photos') as File[], 'portfolio', MAX_FILES_ADMIN);
  const photoUrls = [...kept, ...uploaded].slice(0, MAX_FILES_ADMIN);

  const data = {
    category: d.category,
    titleRu: d.titleRu,
    titleCs: d.titleCs,
    titleEn: d.titleEn,
    descRu: d.descRu,
    descCs: d.descCs,
    descEn: d.descEn,
    liveUrl: d.liveUrl || null,
    sortOrder: d.sortOrder,
    isVisible: d.isVisible,
    photoUrls,
  };

  if (id) await prisma.portfolioItem.update({ where: { id }, data });
  else await prisma.portfolioItem.create({ data });

  revalidatePath('/admin/portfolio');
  revalidatePublic();
  return { status: 'ok' };
}

export async function deletePortfolioItem(id: string) {
  await requireAdmin();
  await prisma.portfolioItem.delete({ where: { id } });
  revalidatePath('/admin/portfolio');
  revalidatePublic();
}

export async function togglePortfolioVisibility(id: string, isVisible: boolean) {
  await requireAdmin();
  await prisma.portfolioItem.update({ where: { id }, data: { isVisible } });
  revalidatePath('/admin/portfolio');
  revalidatePublic();
}
