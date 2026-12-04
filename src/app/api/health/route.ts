import { prisma } from '@/lib/prisma';

// Эндпоинт для healthcheck: Docker HEALTHCHECK, smoke-тест в CI, мониторинг.
// Лежит под /api, поэтому proxy.ts (next-intl) его не трогает, а авторизация
// здесь не нужна: наружу отдаётся только статус, без данных.
export const dynamic = 'force-dynamic';

/** Сколько ждём базу. Healthcheck должен отвечать быстро, а не висеть. */
const DB_TIMEOUT_MS = 2000;

async function checkDb(): Promise<'ok' | 'error'> {
  try {
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise((_, reject) => setTimeout(() => reject(new Error('db timeout')), DB_TIMEOUT_MS)),
    ]);
    return 'ok';
  } catch {
    // Текст ошибки не отдаём: в нём может оказаться хост или имя пользователя базы
    return 'error';
  }
}

export async function GET() {
  const db = await checkDb();
  const ok = db === 'ok';

  return Response.json(
    {
      status: ok ? 'ok' : 'error',
      db,
      // Задаются при сборке образа (build args → ENV). Вне Docker их нет.
      version: process.env.APP_VERSION ?? 'dev',
      commit: process.env.GIT_COMMIT ?? 'unknown',
    },
    {
      status: ok ? 200 : 503,
      headers: { 'Cache-Control': 'no-store' },
    },
  );
}
