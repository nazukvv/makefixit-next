// ============================================================
//  Уведомления владельцу
//  Если RESEND_API_KEY не задан, письма не отправляются, а логируются.
//  Это осознанно: отсутствие почты не должна ронять заявку — она уже
//  сохранена в БД и видна в админке.
// ============================================================

import { Resend } from 'resend';

const KEY = process.env.RESEND_API_KEY;
const TO = process.env.NOTIFY_EMAIL || 'nazukvv@gmail.com';
const FROM = process.env.MAIL_FROM || 'MakeFixIt <onboarding@resend.dev>';

const resend = KEY ? new Resend(KEY) : null;

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

async function send(subject: string, html: string) {
  if (!resend) {
    console.warn(`[mail] RESEND_API_KEY не задан — письмо не отправлено: ${subject}`);
    return;
  }
  try {
    await resend.emails.send({ from: FROM, to: TO, subject, html });
  } catch (err) {
    // Письмо — не критичный путь: заявка/отзыв уже в базе.
    console.error('[mail] не удалось отправить:', err);
  }
}

const row = (label: string, value: string) =>
  `<tr><td style="padding:6px 14px 6px 0;color:#666;vertical-align:top">${esc(label)}</td>` +
  `<td style="padding:6px 0"><b>${esc(value)}</b></td></tr>`;

export function notifyNewLead(lead: {
  id: string;
  name: string;
  contact: string;
  message: string;
  serviceTitle?: string | null;
  photoCount: number;
  locale: string;
}) {
  const site = process.env.NEXT_PUBLIC_SITE_URL || '';
  const html = `
    <h2 style="margin:0 0 14px">Новая заявка с сайта</h2>
    <table style="border-collapse:collapse;font:15px/1.5 -apple-system,Segoe UI,Roboto,sans-serif">
      ${row('Имя', lead.name)}
      ${row('Контакт', lead.contact)}
      ${lead.serviceTitle ? row('Услуга', lead.serviceTitle) : ''}
      ${row('Язык', lead.locale)}
      ${row('Фото', String(lead.photoCount))}
    </table>
    <p style="margin:16px 0 6px;color:#666">Описание:</p>
    <p style="white-space:pre-wrap;margin:0">${esc(lead.message)}</p>
    <p style="margin-top:20px"><a href="${site}/admin/leads">Открыть в админке</a></p>`;
  return send(`Заявка: ${lead.name}`, html);
}

export function notifyNewReview(review: { name: string; rating: number; text: string; locale: string }) {
  const site = process.env.NEXT_PUBLIC_SITE_URL || '';
  const html = `
    <h2 style="margin:0 0 14px">Новый отзыв на модерацию</h2>
    <table style="border-collapse:collapse;font:15px/1.5 -apple-system,Segoe UI,Roboto,sans-serif">
      ${row('Имя', review.name)}
      ${row('Оценка', `${review.rating} / 5`)}
      ${row('Язык', review.locale)}
    </table>
    <p style="margin:16px 0 6px;color:#666">Текст:</p>
    <p style="white-space:pre-wrap;margin:0">${esc(review.text)}</p>
    <p style="margin-top:20px"><a href="${site}/admin/reviews">Одобрить или отклонить</a></p>`;
  return send(`Отзыв на модерацию: ${review.name} (${review.rating}/5)`, html);
}
