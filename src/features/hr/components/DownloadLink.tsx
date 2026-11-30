import type { MouseEvent } from 'react';
import { errorMessage } from '../../../api/http';
import { notify } from '../../../utils/notify';

interface Props {
  /** Absolute URL of the authed backend file route. */
  href: string;
  /** Fetches the file with the session cookie and saves it. */
  onDownload: () => Promise<void>;
}

/**
 * The legacy "download" link of a stored document. The click downloads through the API client (the cookie is sent
 * even when the API is on another origin); a failure (e.g. the file is missing) is shown as a toast.
 */
export function DownloadLink({ href, onDownload }: Props) {
  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    onDownload().catch((err: unknown) => notify.error(errorMessage(err, 'Could not download the file')));
  };
  return <a href={href} download onClick={click}>download</a>;
}
