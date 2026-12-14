/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend base URL including `/api`, e.g. http://localhost:4000/api (see .env.example). */
  readonly VITE_API_URL?: string;
  /** Per-file upload limit in MB, mirroring the backend's MAX_UPLOAD_MB (default 25). */
  readonly VITE_MAX_UPLOAD_MB?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
