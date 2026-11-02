import { Geist, Geist_Mono } from 'next/font/google';

// Подмножества выбраны под три языка сайта:
// latin — английский, latin-ext — чешская диакритика (č, ř, ž, ů),
// cyrillic — русский. Без latin-ext чешский текст поехал бы на запасной шрифт.
export const fontSans = Geist({
  variable: '--font-sans',
  subsets: ['latin', 'latin-ext', 'cyrillic'],
  display: 'swap',
});

export const fontMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin', 'latin-ext', 'cyrillic'],
  display: 'swap',
});

export const fontVariables = `${fontSans.variable} ${fontMono.variable}`;
