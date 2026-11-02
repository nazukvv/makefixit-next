// ============================================================
//  Наполнение базы стартовыми данными: npm run db:seed
//  Идемпотентно — повторный запуск ничего не задваивает.
//  Цены здесь — те, что были на старом сайте. Дальше их правит
//  владелец через /admin/services, скрипт больше не нужен.
// ============================================================

import 'dotenv/config';
import { PrismaClient, ServiceCategory } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

type Seed = {
  slug: string;
  category: ServiceCategory;
  ru: string;
  cs: string;
  en: string;
  price: number;
  unit?: 'hour';
  descRu?: string;
  descCs?: string;
  descEn?: string;
};

const SERVICES: Seed[] = [
  // ---------- Компьютеры ----------
  { slug: 'parts',      category: 'PC', price: 400, ru: 'Замена комплектующих', cs: 'Výměna komponent', en: 'Component replacement' },
  { slug: 'diagnostic', category: 'PC', price: 450, ru: 'Диагностика', cs: 'Diagnostika', en: 'Diagnostics',
    descRu: 'Бесплатно, если делаю ремонт', descCs: 'Zdarma, pokud opravu provedu', descEn: 'Free if I do the repair' },
  { slug: 'cleaning',   category: 'PC', price: 550, ru: 'Чистка и замена термопасты', cs: 'Čištění a výměna teplovodivé pasty', en: 'Cleaning and thermal paste' },
  { slug: 'os',         category: 'PC', price: 700, ru: 'Переустановка ОС', cs: 'Reinstalace systému', en: 'OS reinstall',
    descRu: 'С сохранением данных', descCs: 'Se zachováním dat', descEn: 'Your data is kept' },
  { slug: 'virus',      category: 'PC', price: 800, ru: 'Удаление вирусов', cs: 'Odstranění virů', en: 'Virus removal' },
  { slug: 'build',      category: 'PC', price: 900, ru: 'Сборка ПК', cs: 'Sestavení PC', en: 'PC assembly',
    descRu: 'Работа, без стоимости комплектующих', descCs: 'Práce, bez ceny komponent', descEn: 'Labour only, parts not included' },

  // ---------- Сеть ----------
  { slug: 'wifi',       category: 'NETWORK', price: 900,  ru: 'Настройка Wi-Fi и роутера', cs: 'Nastavení Wi-Fi a routeru', en: 'Wi-Fi and router setup' },
  { slug: 'multiunit',  category: 'NETWORK', price: 1100, unit: 'hour', ru: 'Настройка сети на несколько единиц', cs: 'Nastavení sítě pro několik jednotek', en: 'Network setup across several units',
    descRu: 'Итоговая цена по объекту — индивидуально', descCs: 'Konečná cena podle objektu — individuálně', descEn: 'Final price quoted per site' },
  { slug: 'remote',     category: 'NETWORK', price: 400,  ru: 'Удалённая консультация', cs: 'Konzultace na dálku', en: 'Remote consultation',
    descRu: '20–30 минут', descCs: '20–30 minut', descEn: '20–30 minutes' },
  { slug: 'onsite',     category: 'NETWORK', price: 900,  unit: 'hour', ru: 'Выезд и почасовая работа', cs: 'Výjezd a práce na místě', en: 'Call-out and on-site work' },

  // ---------- Веб ----------
  { slug: 'landing',    category: 'WEB', price: 5000,  ru: 'Одностраничный сайт', cs: 'Jednostránkový web', en: 'Single-page website',
    descRu: 'Фронтенд', descCs: 'Frontend', descEn: 'Front end' },
  { slug: 'fullsite',   category: 'WEB', price: 12000, ru: 'Сайт с бэкендом', cs: 'Web s backendem', en: 'Website with a back end',
    descRu: 'Формы, база данных, админка', descCs: 'Formuláře, databáze, administrace', descEn: 'Forms, database, admin panel' },
  { slug: 'crm-setup',  category: 'WEB', price: 6000,  ru: 'Настройка готовой CRM', cs: 'Nastavení hotového CRM', en: 'Configuring an existing CRM' },
  { slug: 'crm-custom', category: 'WEB', price: 20000, ru: 'Разработка CRM с нуля', cs: 'Vývoj CRM na míru', en: 'Custom CRM development',
    descRu: 'Обсуждается индивидуально', descCs: 'Řeší se individuálně', descEn: 'Quoted individually' },
];

// Тексты, которые владелец может править через админку.
// Ключи совпадают с ключами в messages/*.json — если записи нет,
// страница берёт текст из словаря.
const BLOCKS = [
  'about.whoText',
  'about.steps.s1text',
  'about.steps.s2text',
  'about.steps.s3text',
  'about.steps.s4text',
];

async function main() {
  let created = 0;
  let skipped = 0;

  for (const [i, s] of SERVICES.entries()) {
    // Ключ идемпотентности — русское название: оно уникально в прайсе
    const existing = await prisma.service.findFirst({ where: { titleRu: s.ru } });
    if (existing) {
      skipped++;
      continue;
    }
    await prisma.service.create({
      data: {
        category: s.category,
        titleRu: s.ru,
        titleCs: s.cs,
        titleEn: s.en,
        descRu: s.descRu ?? null,
        descCs: s.descCs ?? null,
        descEn: s.descEn ?? null,
        price: s.price,
        priceIsFrom: true,
        unit: s.unit ?? null,
        sortOrder: i * 10,
        isVisible: true,
      },
    });
    created++;
  }

  const ru = (await import('../messages/ru.json')).default as Record<string, unknown>;
  const cs = (await import('../messages/cs.json')).default as Record<string, unknown>;
  const en = (await import('../messages/en.json')).default as Record<string, unknown>;
  const pick = (dict: Record<string, unknown>, key: string) =>
    key.split('.').reduce<unknown>((acc, part) => (acc as Record<string, unknown>)?.[part], dict) as string;

  for (const key of BLOCKS) {
    await prisma.contentBlock.upsert({
      where: { key },
      create: { key, valueRu: pick(ru, key), valueCs: pick(cs, key), valueEn: pick(en, key) },
      update: {}, // правки владельца не затираем
    });
  }

  console.log(`Услуги: создано ${created}, уже было ${skipped}`);
  console.log(`Текстовые блоки: ${BLOCKS.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
