// Состояние форм живёт отдельно от серверных экшенов.
// В файле с 'use server' разрешены только async-функции: любой другой
// экспорт (объект, строка, константа) роняет сборку с ошибкой
// «A "use server" file can only export async functions».

export type FormState = {
  status: 'idle' | 'ok' | 'error';
  /** Коды ошибок по полям — текст подставляет клиент через словарь */
  errors?: Record<string, string>;
  /** Код общей ошибки: rateLimit | captcha | generic */
  message?: string;
};

export const initialFormState: FormState = { status: 'idle' };
