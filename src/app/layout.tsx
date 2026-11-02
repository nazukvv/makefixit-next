// Корневой layout намеренно пустой: <html> и <body> задают вложенные
// layout'ы — [locale] для публичной части и admin для закрытой.
// Так у админки может быть своя тема и свои провайдеры.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
