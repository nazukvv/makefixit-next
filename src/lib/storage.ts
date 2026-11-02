// ============================================================
//  Хранилище загруженных файлов
//  ------------------------------------------------------------
//  Сейчас: локальный диск (на Render — Persistent Disk, смонтированный
//  в UPLOAD_DIR). Файлы отдаёт роут /api/uploads/[...path].
//
//  Смена на S3-совместимое хранилище (Cloudflare R2, MinIO) не должна
//  трогать бизнес-логику: достаточно дописать сюда второй драйвер и
//  переключить STORAGE_DRIVER. Наружу торчат только put() и publicUrl().
// ============================================================

import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 МБ на файл
/** Лимит для публичных форм — защита от злоупотреблений */
export const MAX_FILES = 3;
/** Админский аплоад авторизован, здесь на кейс нужно больше кадров */
export const MAX_FILES_ADMIN = 10;
export const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'] as const;

// Каталог задаётся переменной окружения (на Render это точка монтирования
// диска). Путь из env непрозрачен для статического анализа, и Turbopack
// на всякий случай тащит в сборку весь проект — отсюда turbopackIgnore.
const UPLOAD_DIR = path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || './uploads');

export type StoredFile = { url: string; bytes: number };

interface StorageDriver {
  put(file: File, prefix: string): Promise<StoredFile>;
  read(relPath: string): Promise<{ body: Buffer; contentType: string } | null>;
}

/* ---------------- локальный диск ---------------- */

const extFor = (mime: string) =>
  ({ 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/heic': '.heic' })[mime] ?? '.bin';

const localDriver: StorageDriver = {
  async put(file, prefix) {
    const dir = path.join(UPLOAD_DIR, prefix);
    await fs.mkdir(dir, { recursive: true });

    const name = `${randomUUID()}${extFor(file.type)}`;
    const bytes = Buffer.from(await file.arrayBuffer());
    // Путь собирается в рантайме, статический анализ его не разбирает и на
    // всякий случай тащит в серверный бандл весь проект — отсюда пометка.
    await fs.writeFile(path.join(/* turbopackIgnore: true */ dir, name), bytes);

    return { url: `/api/uploads/${prefix}/${name}`, bytes: bytes.length };
  },

  async read(relPath) {
    // Защита от выхода за пределы каталога: '../../etc/passwd' и подобное
    const safe = path
      .normalize(relPath)
      .replace(/^([.][.](\/|\\|$))+/, '')
      .replace(/^[/\\]+/, '');
    const full = path.join(UPLOAD_DIR, safe);
    const rootAbs = path.resolve(UPLOAD_DIR);
    if (!path.resolve(full).startsWith(rootAbs)) return null;

    try {
      const body = await fs.readFile(full);
      const ext = path.extname(full).toLowerCase();
      const contentType =
        ({ '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.heic': 'image/heic' })[ext] ??
        'application/octet-stream';
      return { body, contentType };
    } catch {
      return null;
    }
  },
};

/* ---------------- точка расширения ----------------
   Когда понадобится R2:
     1. npm i @aws-sdk/client-s3
     2. написать r2Driver с теми же двумя методами
     3. STORAGE_DRIVER=r2 в переменных окружения
   Вызывающий код менять не придётся.
------------------------------------------------- */
const driver: StorageDriver = localDriver;

/**
 * Сохраняет файлы, молча пропуская всё, что не прошло проверку типа и размера.
 * maxFiles задаётся вызывающим: у публичных форм он жёстче, чем у админки.
 */
export async function putFiles(files: File[], prefix: string, maxFiles = MAX_FILES): Promise<string[]> {
  const accepted = files
    .filter((f) => f && f.size > 0)
    .filter((f) => (ALLOWED_MIME as readonly string[]).includes(f.type))
    .filter((f) => f.size <= MAX_FILE_BYTES)
    .slice(0, maxFiles);

  const saved = await Promise.all(accepted.map((f) => driver.put(f, prefix)));
  return saved.map((s) => s.url);
}

export const readFile = (relPath: string) => driver.read(relPath);
