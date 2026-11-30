import { API_URL, ApiError, http, isApiError } from './http';

/** File name from a `Content-Disposition` header (RFC 5987 `filename*=` first), or null. */
export function fileNameFrom(disposition: string | undefined | null): string | null {
  if (!disposition) return null;
  const star = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(disposition);
  if (star?.[1]) {
    try { return decodeURIComponent(star[1].trim().replace(/^"|"$/g, '')); } catch { /* fall through */ }
  }
  const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(disposition);
  return plain?.[1]?.trim() || null;
}

/** Absolute URL of a backend file route (the href of a download link; the click itself goes through downloadFile). */
export const fileUrl = (path: string): string => `${API_URL.replace(/\/$/, '')}${path}`;

/** Builds a multipart body: text fields as strings, files under their own names (empty entries skipped). */
export function toFormData(fields: Record<string, string | number>, files: Record<string, File | undefined> = {}): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.append(k, String(v));
  for (const [k, f] of Object.entries(files)) if (f) fd.append(k, f);
  return fd;
}

/**
 * Downloads a backend file route (authed by the httpOnly cookie, so a plain <a href> to another origin would not
 * carry it): fetched as a blob through the shared client, then saved with the server's file name.
 */
export async function downloadFile(url: string, fallbackName: string): Promise<void> {
  let res;
  try {
    res = await http.get<Blob>(url, { responseType: 'blob' });
  } catch (e) {
    // The error body arrives as a Blob, so the backend message is lost: name the common case.
    if (isApiError(e, 404)) throw new ApiError(404, e.code, 'Document not found');
    throw e;
  }
  const name = fileNameFrom(res.headers['content-disposition'] as string | undefined) ?? fallbackName;
  const href = URL.createObjectURL(res.data);
  try {
    const a = document.createElement('a');
    a.href = href;
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }
}
