import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const jar = new Map<string, string>();
vi.mock('next/headers', () => ({ cookies: async () => ({ set: (k: string, v: string) => jar.set(k, v), get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined) }) }));
vi.mock('next/cache', () => ({ revalidatePath: () => {} }));

// Repository menulis ke `.mock-data` di process.cwd(); arahkan ke folder sementara agar data demo asli tidak tersentuh.
const originalCwd = process.cwd();
const tmp = mkdtempSync(join(tmpdir(), 'kyc-test-'));
let A: typeof import('@/lib/mock/actions');
let R: typeof import('@/lib/mock/repository');

beforeAll(async () => {
  vi.stubEnv('KYC_DEMO', 'true'); vi.stubEnv('NODE_ENV', 'test');
  process.chdir(tmp);
  vi.resetModules();
  A = await import('@/lib/mock/actions');
  R = await import('@/lib/mock/repository');
});
beforeEach(() => {
  // Setiap test dimulai dari repository mock dan cookie yang bersih agar
  // byte/file dari test sebelumnya tidak memengaruhi assertion berikutnya.
  rmSync(join(tmp, '.mock-data'), { recursive: true, force: true });
  jar.clear();
});
afterAll(() => { process.chdir(originalCwd); rmSync(tmp, { recursive: true, force: true }); vi.unstubAllEnvs(); });

const pdf = (tag = '') => new File([new TextEncoder().encode('%PDF-1.7 ' + tag)], 'KTP Budi.pdf', { type: 'application/pdf' });
function form(docs: string[], type = 'transport') {
  const f = new FormData();
  f.set('partnerType', type); f.set('businessName', 'PT Uji'); f.set('bankName', 'BCA'); f.set('accountNumber', '123456'); f.set('accountHolder', 'Uji');
  for (const d of docs) f.set(d, pdf(d));
  return f;
}

describe('mock backend (server actions)', () => {
  it('menolak dokumen wajib kurang, file kosong, file > 200 KB, dan jenis mitra tidak valid', async () => {
    expect((await A.submitMock(form(['identity', 'nib']))).ok).toBe(false);
    const empty = form(['identity', 'nib']); empty.set('operational', new File([], 'x.pdf'));
    expect((await A.submitMock(empty)).ok).toBe(false);
    const big = form(['identity', 'nib']); big.set('operational', new File([new Uint8Array(200 * 1024 + 1)], 'b.pdf'));
    expect((await A.submitMock(big)).ok).toBe(false);
    expect((await A.submitMock(form([], 'bogus'))).ok).toBe(false);
    const mismatch = form(['identity', 'nib', 'operational']);
    mismatch.set('identity', new File([new TextEncoder().encode('%PDF-1.7 x')], 'fake.png', { type: 'image/png' }));
    expect((await A.submitMock(mismatch)).ok).toBe(false);
    const unsupported = form(['identity', 'nib', 'operational']);
    unsupported.set('identity', new File([new TextEncoder().encode('<html>not rendered</html>')], 'supporting.html', { type: 'text/html' }));
    expect((await A.submitMock(unsupported)).ok).toBe(true);
    const rows = await R.readAll();
    expect(rows).toHaveLength(1);
    expect(rows[0].fileMeta?.identity).toEqual({ name: 'supporting.html', type: 'application/octet-stream' });
  });

  it('menyimpan byte asli dan metadata, dan tidak membocorkan file ke respons publik', async () => {
    const res = await A.submitMock(form(['identity', 'nib', 'operational']));
    expect(res.ok && res.data.status).toBe('pending');
    const [row] = await R.readAll();
    expect(Buffer.from(row.files.identity, 'base64').toString()).toBe('%PDF-1.7 identity');
    expect(row.fileMeta?.identity).toEqual({ name: 'KTP Budi.pdf', type: 'application/pdf' });
    const list = await A.listMock();
    expect(list.ok && JSON.stringify(list.data)).not.toContain(row.files.identity);
    expect(list.ok && Object.keys(list.data[0])).not.toContain('files');
  });

  it('approve, reject (alasan wajib), persist, dan keputusan final tidak bisa diubah', async () => {
    const first = await A.submitMock(form(['identity', 'nib', 'operational']));
    const second = await A.submitMock(form(['identity', 'nib', 'operational']));
    
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    
    const rows = await R.readAll();
    expect(rows).toHaveLength(2);
    
    const [a, b] = rows;
    const approved = await A.decisionMock(a.id, { status: 'verified' });
    expect(approved.ok && approved.data.status).toBe('verified');
    expect((await A.decisionMock(a.id, { status: 'rejected', reason: 'x' })).ok).toBe(false);
    expect((await A.decisionMock(b.id, { status: 'rejected' })).ok).toBe(false);
    expect((await A.decisionMock(b.id, { status: 'rejected', reason: '   ' })).ok).toBe(false);
    expect((await A.decisionMock(b.id, { status: 'rejected', reason: 'NIB salah' })).ok).toBe(true);
    expect((await A.decisionMock(b.id, { status: 'verified' })).ok).toBe(false);
    const after = await R.readAll(); // dibaca ulang dari disk
    expect(after.find(r => r.id === a.id)?.status).toBe('verified');
    expect(after.find(r => r.id === b.id)).toMatchObject({ status: 'rejected', rejectionReason: 'NIB salah' });
    expect((await A.decisionMock('tidak-ada', { status: 'verified' })).ok).toBe(false);
    expect((await A.listMock('bogus' as never)).ok).toBe(false);
  });
});
