// ============================================================
//  Auth.js (NextAuth v5) — один администратор, email + пароль.
//  OAuth намеренно нет: для единственного пользователя это лишний слой.
//
//  Сессия в JWT, а не в БД: так проверка не ходит в Postgres на каждый
//  запрос, а таблицы сессий вообще не нужны.
//
//  Защита маршрутов сделана в src/app/admin/layout.tsx, а не в middleware:
//  bcrypt и Prisma не работают в edge-рантайме, куда Next кладёт middleware.
// ============================================================

import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(200),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: 'jwt', maxAge: 60 * 60 * 24 * 7 },
  pages: { signIn: '/admin/login' },
  trustHost: true,
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Пароль', type: 'password' },
      },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;

        const email = parsed.data.email.toLowerCase();
        const user = await prisma.adminUser.findUnique({ where: { email } });

        // Хэшируем даже при отсутствии пользователя: иначе по времени ответа
        // можно было бы отличить «нет такого email» от «неверный пароль».
        const hash = user?.passwordHash ?? '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidin';
        const ok = await bcrypt.compare(parsed.data.password, hash);

        if (!user || !ok) return null;
        return { id: user.id, email: user.email };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) token.uid = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.uid && session.user) session.user.id = String(token.uid);
      return session;
    },
  },
});
