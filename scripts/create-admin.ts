// ============================================================
//  Создание или смена пароля администратора
//    npm run admin:create -- admin@example.com "пароль"
//
//  Берёт ADMIN_EMAIL и ADMIN_PASSWORD из окружения, если аргументы
//  не переданы — так удобнее запускать разово на Render через Shell.
//  Пароль в базе хранится только как bcrypt-хэш.
// ============================================================

import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const email = (process.argv[2] || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.argv[3] || process.env.ADMIN_PASSWORD || '';

  if (!email || !password) {
    console.error('Укажите email и пароль: npm run admin:create -- admin@example.com "пароль"');
    console.error('либо задайте ADMIN_EMAIL и ADMIN_PASSWORD в переменных окружения.');
    process.exit(1);
  }
  if (password.length < 10) {
    console.error('Пароль короче 10 символов — это админ-доступ, возьмите длиннее.');
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.adminUser.upsert({
    where: { email },
    create: { email, passwordHash },
    update: { passwordHash },
  });

  console.log(`Администратор готов: ${user.email}`);
  console.log('Вход: /admin/login');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
