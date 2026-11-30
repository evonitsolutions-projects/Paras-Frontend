import { useEffect } from 'react';

export const APP_NAME = 'Paras Roadlines';

/** Sets `document.title` to "<title> | Paras Roadlines" and restores the previous title on unmount. */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    const previous = document.title;
    document.title = `${title} | ${APP_NAME}`;
    return () => { document.title = previous; };
  }, [title]);
}
