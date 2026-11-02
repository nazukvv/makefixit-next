import type { Metadata } from 'next';
import { fontVariables } from '@/lib/fonts';
import '../globals.css';

// Админка живёт вне [locale]: она не переводится и не индексируется.
// Поэтому <html>/<body> задаёт этот layout, а не корневой.
export const metadata: Metadata = {
  title: 'Админка — MakeFixIt',
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={fontVariables} suppressHydrationWarning>
      <body className="min-h-dvh bg-muted/40 font-sans antialiased">{children}</body>
    </html>
  );
}
