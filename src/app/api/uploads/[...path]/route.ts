import { NextResponse } from 'next/server';
import { readFile } from '@/lib/storage';

// Файлы лежат вне public/ (на Render это примонтированный диск),
// поэтому отдаём их через роут, а не статикой.
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const file = await readFile(path.join('/'));

  if (!file) return new NextResponse('Not found', { status: 404 });

  return new NextResponse(new Uint8Array(file.body), {
    headers: {
      'Content-Type': file.contentType,
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
