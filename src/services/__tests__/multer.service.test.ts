import { generateFilename, sanitizeUploadBaseName } from '@/services/multer.service';

function fakeFile(originalname: string): Express.Multer.File {
  return { originalname } as Express.Multer.File;
}

describe('sanitizeUploadBaseName', () => {
  it('strips path separators and traversal segments', () => {
    expect(sanitizeUploadBaseName('../../etc/passwd')).toBe('passwd');
    expect(sanitizeUploadBaseName('..\\..\\windows\\evil')).toBe('evil');
    expect(sanitizeUploadBaseName('...hidden')).toBe('hidden');
  });

  it('replaces unsafe characters and falls back when nothing remains', () => {
    expect(sanitizeUploadBaseName('my photo (1).png')).toBe('my_photo_1_.png');
    expect(sanitizeUploadBaseName('///')).toBe('upload');
    expect(sanitizeUploadBaseName('')).toBe('upload');
  });

  it('caps the length', () => {
    expect(sanitizeUploadBaseName('a'.repeat(200))).toHaveLength(60);
  });
});

describe('generateFilename', () => {
  it('uses an unguessable cryptographic suffix and a lowercase extension', () => {
    const name = generateFilename(fakeFile('Holiday Photo.PNG'));
    expect(name).toMatch(
      /^Holiday_Photo-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.png$/,
    );
  });

  it('never repeats a name for the same original file', () => {
    const names = new Set(
      Array.from({ length: 50 }, () => generateFilename(fakeFile('avatar.jpg'))),
    );
    expect(names.size).toBe(50);
  });

  it('neutralises path traversal in the original name', () => {
    const name = generateFilename(fakeFile('../../evil.html'));
    expect(name).not.toContain('/');
    expect(name).not.toContain('..');
    expect(name.startsWith('evil-')).toBe(true);
  });

  it('neutralises path separators returned by a custom generator', () => {
    const name = generateFilename(fakeFile('avatar.jpg'), () => '../../outside/evil.HTML');
    expect(name).toBe('evil.html');
  });

  it('falls back to a generated name when the custom generator throws', () => {
    const name = generateFilename(fakeFile('avatar.jpg'), () => {
      throw new Error('boom');
    });
    expect(name).toMatch(/^avatar-[0-9a-f-]{36}\.jpg$/);
  });
});
