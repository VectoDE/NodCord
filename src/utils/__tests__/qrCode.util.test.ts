import path from 'node:path';

import { resolveQrOutputPath } from '@/utils/qrCode.util';

jest.mock('@/services/logger.service', () => ({
  __esModule: true,
  default: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));

describe('resolveQrOutputPath', () => {
  it('resolves a relative PNG path inside the working directory', () => {
    expect(resolveQrOutputPath('public/qr/code.png')).toBe(
      path.join(process.cwd(), 'public', 'qr', 'code.png'),
    );
  });

  it('refuses paths that escape the working directory', () => {
    expect(() => resolveQrOutputPath('../outside.png')).toThrow(/working directory/);
    expect(() => resolveQrOutputPath('/tmp/outside.png')).toThrow(/working directory/);
  });

  it('refuses non-PNG targets', () => {
    expect(() => resolveQrOutputPath('public/qr/code.txt')).toThrow(/\.png/);
    expect(() => resolveQrOutputPath('public/qr/code')).toThrow(/\.png/);
  });
});
