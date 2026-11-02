'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, MessageSquare, Search, Wrench } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ProcessStep, StepIcon } from '@/lib/process';

const ICONS: Record<StepIcon, typeof Search> = {
  request: MessageSquare,
  estimate: Search,
  work: Wrench,
  check: CheckCircle2,
};

/** Задержка между появлением соседних шагов, мс */
const STAGGER = 130;

/**
 * Таймлайн из четырёх шагов: вертикальный до lg, горизонтальный с lg.
 * Раньше горизонталь включалась с sm, но там колонка сжимается примерно
 * до 180px и текст шага рвётся на пять строк.
 * Шаги проявляются каскадом, когда блок попадает в область видимости,
 * соединительная линия между ними заполняется следом.
 *
 * Анимация стоит на трёх подпорках, чтобы контент нельзя было потерять:
 *   · motion-reduce:* — при включённом «уменьшить движение» всё видно сразу,
 *     причём средствами CSS, ещё до того как выполнится JS;
 *   · <noscript> — без JS шаги показываются статично;
 *   · IntersectionObserver отключается после первого срабатывания.
 */
export function ProcessSteps({ steps, className }: { steps: ProcessStep[]; className?: string }) {
  const ref = useRef<HTMLOListElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShown(true);
        io.disconnect();
      },
      { threshold: 0.2, rootMargin: '0px 0px -10% 0px' },
    );

    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <noscript>
        {/* Без JS состояние «появилось» не наступит — снимаем стартовое скрытие */}
        <style>{`[data-step]{opacity:1!important;transform:none!important}[data-fill]{transform:none!important}`}</style>
      </noscript>

      <ol ref={ref} className={cn('grid gap-8 lg:grid-cols-4 lg:gap-6', className)}>
        {steps.map((step, i) => {
          const Icon = ICONS[step.icon];
          const isLast = i === steps.length - 1;
          const appear = { transitionDelay: shown ? `${i * STAGGER}ms` : '0ms' };
          const fill = { transitionDelay: shown ? `${i * STAGGER + STAGGER}ms` : '0ms' };

          return (
            <li key={step.n} className="relative flex gap-4 lg:flex-col lg:gap-0">
              {/* Соединитель: от центра этой иконки до центра следующей.
                  Ширина считается от колонки плюс gap, поэтому линия
                  заканчивается ровно на следующем узле при любой ширине. */}
              {!isLast && (
                <>
                  <span
                    aria-hidden
                    className="absolute top-12 -bottom-8 left-6 w-px -translate-x-1/2 overflow-hidden bg-border lg:hidden"
                  >
                    <span
                      data-fill
                      style={fill}
                      className={cn(
                        'block h-full w-full origin-top bg-primary transition-transform duration-700 ease-out',
                        'motion-reduce:scale-y-100 motion-reduce:transition-none',
                        shown ? 'scale-y-100' : 'scale-y-0',
                      )}
                    />
                  </span>

                  <span
                    aria-hidden
                    className="absolute top-6 left-6 hidden h-px w-[calc(100%+1.5rem)] -translate-y-1/2 overflow-hidden bg-border lg:block"
                  >
                    <span
                      data-fill
                      style={fill}
                      className={cn(
                        'block h-full w-full origin-left bg-primary transition-transform duration-700 ease-out',
                        'motion-reduce:scale-x-100 motion-reduce:transition-none',
                        shown ? 'scale-x-100' : 'scale-x-0',
                      )}
                    />
                  </span>
                </>
              )}

              {/* Узел таймлайна.
                  Фон обязан быть непрозрачным: соединительная линия проходит
                  под иконкой (она соединяет центры узлов), и полупрозрачный
                  bg-primary/10 просвечивал её насквозь. Поэтому у самого круга
                  остаётся сплошной bg-background, а подсветка активного шага
                  лежит отдельным слоем поверх него. */}
              <span
                data-step
                style={appear}
                className={cn(
                  'relative z-10 grid size-12 shrink-0 place-items-center overflow-hidden rounded-full border bg-background',
                  'transition-[opacity,transform,border-color] duration-500 ease-out',
                  'motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none',
                  shown
                    ? 'translate-y-0 border-primary/40 text-primary opacity-100'
                    : 'translate-y-2 border-border text-muted-foreground opacity-0',
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'absolute inset-0 rounded-full transition-colors duration-500',
                    'motion-reduce:transition-none',
                    shown ? 'bg-primary/10' : 'bg-transparent',
                  )}
                />
                <Icon className="relative size-5" aria-hidden />
              </span>

              {/* Номер вынесен из круга: у того теперь overflow-hidden,
                  иначе бейдж обрезало бы по его границе */}
              <span
                data-step
                style={appear}
                aria-hidden
                className={cn(
                  'absolute top-0 left-0 z-20 grid size-5 translate-x-8 -translate-y-1 place-items-center rounded-full bg-primary font-mono text-[10px] font-bold text-primary-foreground',
                  'transition-opacity duration-500 ease-out motion-reduce:opacity-100 motion-reduce:transition-none',
                  shown ? 'opacity-100' : 'opacity-0',
                )}
              >
                {step.n}
              </span>

              <div
                data-step
                style={appear}
                className={cn(
                  'min-w-0 pb-1 transition-[opacity,transform] duration-500 ease-out lg:pt-5',
                  'motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none',
                  shown ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0',
                )}
              >
                <h3 className="font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
