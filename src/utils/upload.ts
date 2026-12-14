const DEFAULT_MAX_UPLOAD_MB = 25;

/** A positive number of MB from an env value, else the default (25, the backend's MAX_UPLOAD_MB). */
export function parseMaxUploadMb(raw: unknown, fallback = DEFAULT_MAX_UPLOAD_MB): number {
  const n = typeof raw === 'string' && raw.trim() !== '' ? Number(raw.trim()) : Number.NaN;
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/**
 * Per-file upload limit in MB. Mirrors the backend's MAX_UPLOAD_MB (backend/.env); set VITE_MAX_UPLOAD_MB when the
 * backend uses another value. Files are checked against it before sending, so a big scan is refused with a clear
 * message instead of a failed upload.
 */
export const MAX_UPLOAD_MB: number = parseMaxUploadMb(import.meta.env.VITE_MAX_UPLOAD_MB);

const MB = 1024 * 1024;

/** Message naming the field, the file, its size and the limit when the file is bigger than the limit; else null. */
export function oversizeMessage(label: string, file: File | undefined, maxMb: number = MAX_UPLOAD_MB): string | null {
  if (!file || file.size <= maxMb * MB) return null;
  return `${label}: "${file.name}" is ${(file.size / MB).toFixed(1)} MB, larger than the ${maxMb} MB limit per file. Please choose a smaller file.`;
}

/** The message for the first oversize file of a set of [label, file] pairs, or null when all fit. */
export function firstOversize(files: ReadonlyArray<readonly [string, File | undefined]>, maxMb: number = MAX_UPLOAD_MB): string | null {
  for (const [label, file] of files) {
    const msg = oversizeMessage(label, file, maxMb);
    if (msg) return msg;
  }
  return null;
}
