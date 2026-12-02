import { describe, expect, it } from 'vitest';
import { detectType, safeFileName, validateDocumentBytes } from '../lib/mock/document-meta';

const pdf = new TextEncoder().encode('%PDF-1.7 x');
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);

describe('detectType', () => {
  it('mengenali PDF dan PNG sebagai inline', () => {
    expect(detectType(pdf)).toMatchObject({ mime: 'application/pdf', ext: 'pdf', inline: true });
    expect(detectType(png)).toMatchObject({ mime: 'image/png', ext: 'png', inline: true });
  });
  it('mengenali signature gambar lain yang didukung', () => {
    expect(detectType(new Uint8Array([0xff, 0xd8, 0xff, 0x00])).mime).toBe('image/jpeg');
    expect(detectType(new TextEncoder().encode('GIF89a')).mime).toBe('image/gif');
    expect(detectType(new TextEncoder().encode('RIFF0000WEBP')).mime).toBe('image/webp');
  });
  it('tidak menampilkan SVG/HTML/tidak dikenal secara inline', () => {
    for (const s of ['<svg xmlns="x"></svg>', '<html><script>1</script>', 'random']) {
      expect(detectType(new TextEncoder().encode(s))).toMatchObject({ mime: 'application/octet-stream', inline: false });
    }
  });
});

describe('validateDocumentBytes', () => {
  it('menerima signature yang didukung dan MIME yang cocok atau kosong', () => {
    expect(validateDocumentBytes(pdf, 'application/pdf')?.mime).toBe('application/pdf');
    expect(validateDocumentBytes(png, '')?.mime).toBe('image/png');
  });
  it('menolak file kosong dan MIME spoofing pada signature yang dikenali', () => {
    expect(validateDocumentBytes(new Uint8Array(), 'application/pdf')).toBeNull();
    expect(validateDocumentBytes(pdf, 'image/png')).toBeNull();
  });
  it('mengklasifikasikan format tak dikenal sebagai octet-stream untuk unduhan aman', () => {
    expect(validateDocumentBytes(new TextEncoder().encode('<html>bad</html>'), 'text/html')).toMatchObject({
      mime: 'application/octet-stream', inline: false, ext: 'bin',
    });
  });
});

describe('safeFileName', () => {
  it('membuang path dan karakter berbahaya serta menormalkan ekstensi', () => {
    const name = safeFileName('..\\..\\evil"\r\n.html', 'identity', 'pdf');
    expect(name).toBe('evil.pdf');
    expect(name).not.toMatch(/[\\/"\r\n]/);
    expect(safeFileName('/etc/passwd', 'identity', 'pdf')).toBe('passwd.pdf');
    expect(safeFileName('proposal.docx', 'identity', 'bin')).toBe('proposal.docx');
    expect(safeFileName(undefined, 'bad\r\nname', 'pdf')).toBe('bad__name.pdf');
  });
  it('memakai fallback bila nama kosong (record lama)', () => {
    expect(safeFileName(undefined, 'nib', 'png')).toBe('nib.png');
    expect(safeFileName('..', 'nib', 'png')).toBe('nib.png');
  });
});
