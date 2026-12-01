import { readAll } from '@/lib/mock/repository';
import { detectType, safeFileName } from '@/lib/mock/document-meta';

export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: Promise<{ id: string; key: string }> }) {
  if (process.env.KYC_DEMO !== 'true' || process.env.NODE_ENV === 'production') return new Response(null, { status: 404 });
  const { id, key } = await params;
  const row = (await readAll()).find((r) => r.id === id);
  if (!row || !Object.prototype.hasOwnProperty.call(row.files, key)) return new Response(null, { status: 404 });

  // Byte asli dikembalikan apa adanya. Tipe ditentukan dari isi file, bukan dari MIME/nama kiriman klien.
  const bytes = new Uint8Array(Buffer.from(row.files[key], 'base64'));
  const type = detectType(bytes);
  // Record lama tanpa fileMeta tetap terbaca: nama dibuat dari kunci dokumen + ekstensi hasil deteksi.
  const filename = safeFileName(row.fileMeta?.[key]?.name, key, type.ext);
  const disposition = type.inline ? 'inline' : 'attachment';

  return new Response(bytes, {
    headers: {
      'Content-Type': type.mime,
      'Content-Disposition': `${disposition}; filename="${filename.replace(/[^\x20-\x7e]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      'Content-Length': String(bytes.byteLength),
      'X-Content-Type-Options': 'nosniff',
      // CSP sandbox hanya untuk gambar: sandbox memblokir penampil PDF bawaan Chrome.
      ...(type.mime.startsWith('image/') ? { 'Content-Security-Policy': "sandbox; default-src 'none'; img-src 'self' data:" } : {}),
      'Cache-Control': 'no-store',
    },
  });
}
