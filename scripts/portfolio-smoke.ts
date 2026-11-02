// Сквозная проверка портфолио против запущенного сервера.
// Создаёт видимую и скрытую работу, дёргает публичные страницы,
// сверяет поведение и прибирает за собой.
//
// Запуск:  npx tsx scripts/portfolio-smoke.ts [базовый-URL]
// По умолчанию базовый URL — http://127.0.0.1:3100

import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const BASE = process.argv[2] || 'http://127.0.0.1:3100';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const ok = (cond: boolean) => (cond ? 'OK  ' : 'ПЛОХО');

async function status(path: string) {
  const res = await fetch(BASE + path, { redirect: 'manual' });
  return res.status;
}

async function body(path: string) {
  const res = await fetch(BASE + path);
  return res.text();
}

async function main() {
  const marker = `Кейс-проверка-${Date.now()}`;

  const visible = await prisma.portfolioItem.create({
    data: {
      category: 'WEB',
      titleRu: marker,
      titleCs: `${marker} CS`,
      titleEn: `${marker} EN`,
      descRu: 'Одностраничный сайт с формой заявки и админкой для правки прайса.',
      descCs: 'Jednostránkový web s poptávkovým formulářem a administrací ceníku.',
      descEn: 'A single-page site with a request form and an admin panel.',
      liveUrl: 'https://example.com',
      photoUrls: ['/api/uploads/portfolio/demo-1.png'],
      sortOrder: 1,
      isVisible: true,
    },
  });

  const hidden = await prisma.portfolioItem.create({
    data: {
      category: 'PC',
      titleRu: `${marker}-скрытая`,
      titleCs: `${marker}-skryta`,
      titleEn: `${marker}-hidden`,
      descRu: 'Не должна попасть на публичную страницу.',
      descCs: 'Nemá se objevit na veřejné stránce.',
      descEn: 'Must not appear on the public page.',
      sortOrder: 2,
      isVisible: false,
    },
  });

  const listRu = await body('/ru/portfolio');
  const listCs = await body('/cs/portfolio');
  const listEn = await body('/en/portfolio');

  console.log(ok(listRu.includes(marker)), 'видимая работа есть на /ru/portfolio');
  console.log(ok(listCs.includes(`${marker} CS`)), 'на /cs/portfolio заголовок по-чешски');
  console.log(ok(listEn.includes(`${marker} EN`)), 'на /en/portfolio заголовок по-английски');
  console.log(ok(!listRu.includes('скрытая')), 'скрытая работа в списке не появилась');
  console.log(ok(listRu.includes('example.com')), 'ссылка на сайт выведена у карточки');

  const sVisible = await status(`/ru/portfolio/${visible.id}`);
  const sHidden = await status(`/ru/portfolio/${hidden.id}`);
  console.log(ok(sVisible === 200), `прямая ссылка на видимую: ${sVisible}`);
  console.log(ok(sHidden === 404), `прямая ссылка на скрытую: ${sHidden} (ожидали 404)`);

  await prisma.portfolioItem.deleteMany({ where: { id: { in: [visible.id, hidden.id] } } });
  console.log('OK   прибрано за собой');
}

main()
  .catch((e) => {
    console.error('ОШИБКА:', e.message || e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
