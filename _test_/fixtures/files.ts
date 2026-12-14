export const MB = 1024 * 1024;

/** A File whose size is faked (no need to allocate megabytes in jsdom). */
export const sizedFile = (name: string, bytes: number, type = 'application/pdf'): File => {
  const f = new File(['x'], name, { type });
  Object.defineProperty(f, 'size', { value: bytes });
  return f;
};
