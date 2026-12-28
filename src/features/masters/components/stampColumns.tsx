import type { Stamp } from '../../../types/masters';
import type { PlainColumn } from './PlainTable';

/** "Added By" for everyone; "Last Updated" only when `showUpdated` (the admin) on the lists every manager shares. */
export function stampColumns<T extends Stamp>(showUpdated = true): PlainColumn<T>[] {
  const added: PlainColumn<T> = { header: 'Added By', cell: (r) => r.addedBy || '-' };
  if (!showUpdated) return [added];
  return [added, { header: 'Last Updated', cell: (r) => (r.updatedBy ? `${r.updatedBy} (${r.updatedAt})` : '-') }];
}
