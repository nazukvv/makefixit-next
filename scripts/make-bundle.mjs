// ============================================================
//  Сборка самодостаточного бандла для загрузки на хостинг.
//  Запуск: npm run bundle
//
//  next build с output:'standalone' кладёт сервер и минимальные
//  node_modules в .next/standalone, но public/ и .next/static туда
//  не копирует — это делаем здесь. Плюс кладём prisma/ рядом:
//  миграции удобнее держать под рукой.
//
//  Скрипт на Node, а не на shell, чтобы одинаково работал
//  из Git Bash, PowerShell и cmd.
// ============================================================

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const standalone = path.join(root, '.next', 'standalone');

if (!fs.existsSync(path.join(standalone, 'server.js'))) {
  console.error('Не вижу .next/standalone/server.js — сначала выполните npm run build.');
  console.error('Проверьте, что в next.config.ts стоит output: "standalone".');
  process.exit(1);
}

const copy = (from, to, label) => {
  if (!fs.existsSync(from)) {
    console.log(`  пропуск: ${label} (нет ${path.relative(root, from)})`);
    return;
  }
  fs.rmSync(to, { recursive: true, force: true });
  fs.cpSync(from, to, { recursive: true });
  console.log(`  + ${label}`);
};

console.log('Собираю бандл в .next/standalone:');
copy(path.join(root, 'public'), path.join(standalone, 'public'), 'public/');
copy(path.join(root, '.next', 'static'), path.join(standalone, '.next', 'static'), '.next/static/');
copy(path.join(root, 'prisma'), path.join(standalone, 'prisma'), 'prisma/ (миграции)');

// Размер — полезно видеть сразу: на хостинге с 1 ГБ диска это важно
const size = (dir) => {
  let total = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    total += e.isDirectory() ? size(p) : fs.statSync(p).size;
  }
  return total;
};

console.log(`\nГотово. Размер бандла: ${(size(standalone) / 1024 / 1024).toFixed(1)} МБ`);
console.log('Загружать на сервер нужно содержимое .next/standalone целиком.');
console.log('Запуск на сервере: node server.js  (порт и хост — через PORT и HOSTNAME)');
