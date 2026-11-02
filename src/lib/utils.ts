export { cn } from "cn"

/**
 * Единый вид hover у карточек публичного сайта: лёгкий подъём и акцентная рамка.
 * Рамка у Card нарисована через ring, а не border, поэтому и подсветка на ring —
 * hover:border-* на такой карточке ничего не делает.
 */
export const CARD_HOVER =
  'transition-[translate,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-lg hover:ring-primary/50 motion-reduce:transition-none motion-reduce:hover:translate-y-0';
