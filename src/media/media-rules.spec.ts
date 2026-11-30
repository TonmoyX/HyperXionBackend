import { sniffMime, validateDeclaredUpload } from './media-rules';

describe('media rules', () => {
  it('detects real signatures', () => {
    expect(sniffMime(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(sniffMime(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('image/png');
    expect(sniffMime(Buffer.from('%PDF-1.7'))).toBe('application/pdf');
    expect(sniffMime(Buffer.from('RIFF\0\0\0\0WEBPVP8 '))).toBe('image/webp');
  });

  it('rejects disguised files', () => {
    expect(sniffMime(Buffer.from('<svg onload=alert(1)>'))).toBeNull();
    expect(sniffMime(Buffer.from('MZ\x90\x00'))).toBeNull();
  });

  it('enforces allowed types and size limits', () => {
    expect(validateDeclaredUpload('image/svg+xml', 100).ok).toBe(false);
    expect(validateDeclaredUpload('image/png', 0).ok).toBe(false);
    expect(validateDeclaredUpload('image/png', 50 * 1024 * 1024).ok).toBe(false);
    expect(validateDeclaredUpload('image/png', 1024).ok).toBe(true);
  });

  it('detects audio files by signature', () => {
    expect(sniffMime(Buffer.from('ID3\x04\x00\x00\x00\x00\x00\x00', 'latin1'))).toBe('audio/mpeg');
    expect(sniffMime(Buffer.from([0xff, 0xfb, 0x90, 0x64]))).toBe('audio/mpeg');
    expect(sniffMime(Buffer.from('OggS\x00\x02', 'latin1'))).toBe('audio/ogg');
    expect(sniffMime(Buffer.from('RIFF\x24\x08\x00\x00WAVEfmt ', 'latin1'))).toBe('audio/wav');
    expect(sniffMime(Buffer.from('\x00\x00\x00\x20ftypM4A \x00\x00', 'latin1'))).toBe('audio/mp4');
    expect(sniffMime(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg'); // JPEG is not mistaken for MP3
    expect(validateDeclaredUpload('audio/mpeg', 5 * 1024 * 1024).ok).toBe(true);
    expect(validateDeclaredUpload('audio/mpeg', 40 * 1024 * 1024).ok).toBe(false);
  });
});
