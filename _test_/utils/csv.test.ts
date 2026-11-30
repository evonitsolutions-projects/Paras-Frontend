import { toCsv, downloadCsv } from '../../src/utils/csv';

describe('toCsv', () => {
  it('joins rows with CRLF and escapes quotes, commas, newlines', () => {
    expect(toCsv([['a', 'b,c'], ['say "hi"', 'x\ny']])).toBe('a,"b,c"\r\n"say ""hi""","x\ny"');
  });
  it('renders numbers, null and undefined', () => {
    expect(toCsv([[1, null, undefined, 2.5]])).toBe('1,,,2.5');
  });
  it('returns empty string for no rows', () => {
    expect(toCsv([])).toBe('');
  });
});

describe('downloadCsv', () => {
  it('creates a blob link, clicks it, and revokes the url', () => {
    const create = vi.fn(() => 'blob:x');
    const revoke = vi.fn();
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    downloadCsv('out.csv', 'a,b');
    expect(create).toHaveBeenCalledWith(expect.any(Blob));
    expect(click).toHaveBeenCalled();
    expect(revoke).toHaveBeenCalledWith('blob:x');
    click.mockRestore();
  });
});
