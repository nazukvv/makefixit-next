'use client';

import { useEffect, useState } from 'react';

/**
 * true, когда страница прокручена дальше порога.
 * Нужен шапке, чтобы на самом верху она была лёгкой, а при скролле
 * отделялась от контента тенью и более плотным фоном.
 *
 * Слушатель пассивный — он только читает scrollY и не мешает прокрутке.
 */
export function useScrolled(threshold = 8) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold);

    // Первый замер сразу: страницу могли открыть уже прокрученной
    // (переход по якорю или восстановление позиции браузером).
    onScroll();

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [threshold]);

  return scrolled;
}
