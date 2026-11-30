import { useEffect, useState } from 'react';
import { parcelsApi } from '../../../api/parcels';
import { errorMessage, isApiError } from '../../../api/http';
import type { Parcel } from '../../../types/parcel';

export type ParcelState = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; parcel: Parcel };

export const PARCEL_NOT_FOUND = 'Parcel not found';

/** Loads one parcel from GET /parcels/:id; pass undefined to skip (e.g. on the add page). A bad id or 404 reads "Parcel not found". */
export function useParcel(id: string | undefined): ParcelState {
  const [state, setState] = useState<ParcelState>({ status: 'loading' });
  useEffect(() => {
    if (id === undefined) return;
    const n = Number(id);
    if (!Number.isInteger(n) || n <= 0) { setState({ status: 'error', message: PARCEL_NOT_FOUND }); return; }
    let alive = true;
    setState({ status: 'loading' });
    parcelsApi.get(n).then(
      (parcel) => { if (alive) setState({ status: 'ready', parcel }); },
      (e: unknown) => { if (alive) setState({ status: 'error', message: isApiError(e, 404) ? PARCEL_NOT_FOUND : errorMessage(e, 'Could not load parcel') }); },
    );
    return () => { alive = false; };
  }, [id]);
  return state;
}
