import { prisma } from './prisma';
import type { Service, Review, PortfolioItem } from '@/generated/prisma/client';
import type { Locale } from './validation';

const cap = (l: Locale) => (l.charAt(0).toUpperCase() + l.slice(1)) as 'Ru' | 'Cs' | 'En';

/** Название услуги на нужном языке с запасным вариантом на русский. */
export const serviceTitle = (s: Service, locale: Locale) => s[`title${cap(locale)}`] || s.titleRu;
export const serviceDesc = (s: Service, locale: Locale) => s[`desc${cap(locale)}`] || null;

export async function getVisibleServices() {
  return prisma.service.findMany({
    where: { isVisible: true },
    orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }],
  });
}

export async function getServiceOptions(locale: Locale) {
  const services = await getVisibleServices();
  return services.map((s) => ({ id: s.id, title: serviceTitle(s, locale) }));
}

export async function getApprovedReviews(limit?: number) {
  return prisma.review.findMany({
    where: { status: 'APPROVED' },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
}

export async function getReviewStats() {
  const agg = await prisma.review.aggregate({
    where: { status: 'APPROVED' },
    _avg: { rating: true },
    _count: true,
  });
  return {
    count: agg._count,
    average: agg._avg.rating ? Math.round(agg._avg.rating * 10) / 10 : 0,
  };
}

/**
 * Текстовый блок из БД. Если владелец его не правил — вернётся null,
 * и страница возьмёт текст из словаря next-intl.
 */
export async function getContentBlocks(locale: Locale): Promise<Record<string, string>> {
  const rows = await prisma.contentBlock.findMany();
  const key = `value${cap(locale)}` as 'valueRu' | 'valueCs' | 'valueEn';
  return Object.fromEntries(rows.map((r) => [r.key, r[key] || r.valueRu]));
}

export type { Service, Review };

/* ---------------- портфолио ---------------- */

export const portfolioTitle = (p: PortfolioItem, locale: Locale) => p[`title${cap(locale)}`] || p.titleRu;
export const portfolioDesc = (p: PortfolioItem, locale: Locale) => p[`desc${cap(locale)}`] || p.descRu;

export async function getVisiblePortfolio(limit?: number) {
  return prisma.portfolioItem.findMany({
    where: { isVisible: true },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    take: limit,
  });
}

export type { PortfolioItem };
