import { useCallback, useEffect, useState } from 'react';
import { citiesApi } from '../../../api/cities';
import { materialsApi } from '../../../api/materials';
import { errorMessage } from '../../../api/http';
import { notify } from '../../../utils/notify';

const distinct = (names: string[]) => [...new Set(names)];

export interface Lookups {
  /** DISTINCT city names, in id order. */
  cities: string[];
  /** DISTINCT material names, in id order. */
  materials: string[];
  loading: boolean;
  /** Re-reads cities and materials (after a modal added one). */
  reload: () => Promise<void>;
}

/** The two short lookup tables behind the parcel form's selects (city, add_material). Customers come from /lookup as typed. */
export function useLookups(): Lookups {
  const [cities, setCities] = useState<string[]>([]);
  const [materials, setMaterials] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      const [c, m] = await Promise.all([citiesApi.list(), materialsApi.list()]);
      setCities(distinct(c.map((x) => x.name)));
      setMaterials(distinct(m.map((x) => x.name)));
    } catch (e) {
      notify.error(errorMessage(e, 'Could not load places and materials'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  return { cities, materials, loading, reload };
}
