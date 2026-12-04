// Smoke-тесты схем валидации: формы заявки и отзыва — единственный вход
// данных от анонимных посетителей, поэтому их правила стоит зафиксировать.
// Запуск: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fieldErrors, leadSchema, parseForm, reviewSchema } from './validation';

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  return fd;
};

const validLead = {
  name: 'Petra',
  contact: '+420 777 123 456',
  message: 'Notebook se přehřívá a vypíná.',
  locale: 'cs',
  consent: 'on',
};

test('lead: valid form passes and strings are trimmed', () => {
  const r = parseForm(leadSchema, form({ ...validLead, name: '  Petra  ' }));
  assert.ok(r.success);
  assert.equal(r.data.name, 'Petra');
  assert.equal(r.data.consent, true);
});

test('lead: missing consent is rejected with consent_required', () => {
  const r = parseForm(leadSchema, form({ ...validLead, consent: 'off' }));
  assert.ok(!r.success);
  assert.equal(fieldErrors(r.error).consent, 'consent_required');
});

test('lead: too short message and unknown locale are rejected', () => {
  const r = parseForm(leadSchema, form({ ...validLead, message: 'short', locale: 'de' }));
  assert.ok(!r.success);
  const errors = fieldErrors(r.error);
  assert.ok(errors.message);
  assert.ok(errors.locale);
});

test('review: rating is coerced from form text and limited to 1..5', () => {
  const base = { name: 'Tomáš', text: 'Wi-Fi funguje bez výpadku.', locale: 'cs', consent: 'on' };

  const ok = parseForm(reviewSchema, form({ ...base, rating: '5' }));
  assert.ok(ok.success);
  assert.equal(ok.data.rating, 5);

  for (const rating of ['0', '6', '4.5', 'abc']) {
    assert.ok(!parseForm(reviewSchema, form({ ...base, rating })).success, `rating ${rating} must fail`);
  }
});
