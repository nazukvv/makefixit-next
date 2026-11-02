import { getTranslations } from 'next-intl/server';
import { getContentBlocks } from './queries';
import type { Locale } from './validation';

/**
 * Четыре шага работы. Единственный источник данных для блока на главной
 * и для страницы /about — чтобы правки владельца через админку
 * (таблица ContentBlock) работали в обоих местах сразу.
 *
 * Если записи в БД нет, текст берётся из словаря messages/*.json.
 */

export const STEP_ICONS = ['request', 'estimate', 'work', 'check'] as const;
export type StepIcon = (typeof STEP_ICONS)[number];

export type ProcessStep = {
  n: number;
  title: string;
  text: string;
  icon: StepIcon;
};

export async function getProcessSteps(locale: Locale): Promise<ProcessStep[]> {
  const [t, blocks] = await Promise.all([
    getTranslations({ locale, namespace: 'about' }),
    getContentBlocks(locale),
  ]);

  return [1, 2, 3, 4].map((n, i) => ({
    n,
    title: t(`steps.s${n}` as 's1'),
    text: blocks[`about.steps.s${n}text`] || t(`steps.s${n}text` as 's1text'),
    icon: STEP_ICONS[i],
  }));
}
