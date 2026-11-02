'use client';

import { ThemeProvider as NextThemesProvider } from 'next-themes';
import type { ComponentProps } from 'react';

/**
 * Тонкая обёртка над next-themes.
 *
 * Нужна потому, что сам ThemeProvider — клиентский компонент, а layout
 * серверный: без этой прослойки его нельзя было бы оттуда импортировать.
 *
 * Класс .dark на <html> next-themes ставит блокирующим inline-скриптом
 * ещё до первой отрисовки, поэтому вспышки белым при загрузке не бывает.
 */
export function ThemeProvider({ children, ...props }: ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
