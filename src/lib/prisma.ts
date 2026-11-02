import { PrismaClient } from '@/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

// Prisma 7 работает через driver adapter, без Rust-движка.
// Для Render это плюс: в сборку не тянутся бинарники под платформу.
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

// В dev Next перезагружает модули на каждое изменение — без глобального
// синглтона мы бы открывали новый пул соединений при каждом hot reload.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
