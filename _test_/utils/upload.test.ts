import { MAX_UPLOAD_MB, firstOversize, oversizeMessage, parseMaxUploadMb } from '../../src/utils/upload';
import { MB, sizedFile } from '../fixtures/files';

describe('upload size limit', () => {
  it('mirrors the backend MAX_UPLOAD_MB: 25 MB unless VITE_MAX_UPLOAD_MB says otherwise', () => {
    expect(MAX_UPLOAD_MB).toBe(25);
    expect(parseMaxUploadMb(undefined)).toBe(25);
    expect(parseMaxUploadMb('')).toBe(25);
    expect(parseMaxUploadMb('abc')).toBe(25);
    expect(parseMaxUploadMb('0')).toBe(25);
    expect(parseMaxUploadMb('-3')).toBe(25);
    expect(parseMaxUploadMb('10')).toBe(10);
    expect(parseMaxUploadMb(' 7.5 ')).toBe(7.5);
  });

  it('accepts a file up to the limit and names the file, its size and the limit when it is bigger', () => {
    expect(oversizeMessage('RC Book', sizedFile('rc.pdf', 25 * MB), 25)).toBeNull();
    expect(oversizeMessage('RC Book', sizedFile('rc.pdf', 30 * MB), 25)).toBe('RC Book: "rc.pdf" is 30.0 MB, larger than the 25 MB limit per file. Please choose a smaller file.');
    expect(oversizeMessage('License', sizedFile('scan.jpg', 6 * MB + MB / 2), 5)).toBe('License: "scan.jpg" is 6.5 MB, larger than the 5 MB limit per file. Please choose a smaller file.');
    expect(oversizeMessage('PAN', undefined, 25)).toBeNull();
  });

  it('reports the first oversize file of a set (or null)', () => {
    const ok = sizedFile('a.pdf', MB);
    const big = sizedFile('big.png', 26 * MB, 'image/png');
    expect(firstOversize([['RC Book', ok], ['License', undefined]], 25)).toBeNull();
    expect(firstOversize([['RC Book', ok], ['Insurance', big]], 25)).toBe('Insurance: "big.png" is 26.0 MB, larger than the 25 MB limit per file. Please choose a smaller file.');
    expect(firstOversize([['RC Book', big]])).toMatch(/25 MB limit/);
  });
});
