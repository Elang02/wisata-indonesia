import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const PDF = Buffer.from('%PDF-1.7 contoh');
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('x')]);
const HTML = Buffer.from('<html><script>alert(1)</script></html>');
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');

const rows = [
  { id: 'new', files: { identity: PDF.toString('base64'), nib: HTML.toString('base64'), svg: SVG.toString('base64') },
    fileMeta: { identity: { name: 'KTP "Budi".pdf', type: 'application/pdf' }, nib: { name: 'nib.pdf', type: 'application/pdf' }, svg: { name: 'logo.svg', type: 'image/svg+xml' } } },
  { id: 'old', files: { identity: PNG.toString('base64') } }, // record lama tanpa fileMeta
];
vi.mock('@/lib/mock/repository', () => ({ readAll: async () => rows }));

async function get(id: string, key: string) {
  const { GET } = await import('@/app/api/mock/documents/[id]/[key]/route');
  return GET(new Request('http://localhost/x'), { params: Promise.resolve({ id, key }) });
}

describe('GET /api/mock/documents/[id]/[key]', () => {
  beforeEach(() => { vi.stubEnv('KYC_DEMO', 'true'); vi.stubEnv('NODE_ENV', 'test'); });
  afterEach(() => vi.unstubAllEnvs());

  it('mengembalikan byte asli PDF secara inline dengan nama asli yang aman', async () => {
    const res = await get('new', 'identity');
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('application/pdf');
    expect(res.headers.get('Content-Disposition')).toMatch(/^inline;/);
    expect(res.headers.get('Content-Disposition')).not.toContain('"Budi"');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(Buffer.from(await res.arrayBuffer()).equals(PDF)).toBe(true);
  });
  it('record lama tanpa metadata tetap terbaca (PNG inline, nama dari kunci)', async () => {
    const res = await get('old', 'identity');
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('image/png');
    expect(res.headers.get('Content-Disposition')).toContain('identity.png');
    expect(res.headers.get('Content-Security-Policy')).toContain('sandbox');
    expect(Buffer.from(await res.arrayBuffer()).equals(PNG)).toBe(true);
  });
  it('HTML yang menyamar sebagai PDF diunduh sebagai lampiran, bukan dirender', async () => {
    const res = await get('new', 'nib');
    expect(res.headers.get('Content-Type')).toBe('application/octet-stream');
    expect(res.headers.get('Content-Disposition')).toMatch(/^attachment;/);
  });
  it('SVG tidak pernah ditampilkan inline walau MIME klien image/svg+xml', async () => {
    const res = await get('new', 'svg');
    expect(res.headers.get('Content-Type')).toBe('application/octet-stream');
    expect(res.headers.get('Content-Disposition')).toMatch(/^attachment;/);
  });
  it('404 untuk id, kunci tidak ada, dan kunci prototype', async () => {
    for (const [id, key] of [['nope', 'identity'], ['new', 'management'], ['new', '__proto__'], ['new', 'constructor']]) {
      expect((await get(id, key)).status).toBe(404);
    }
  });
  it('404 bila demo nonaktif atau NODE_ENV=production', async () => {
    vi.stubEnv('KYC_DEMO', 'false');
    expect((await get('new', 'identity')).status).toBe(404);
    vi.stubEnv('KYC_DEMO', 'true'); vi.stubEnv('NODE_ENV', 'production');
    expect((await get('new', 'identity')).status).toBe(404);
  });
});
