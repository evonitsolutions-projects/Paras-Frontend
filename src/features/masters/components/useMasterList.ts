import { useCallback, useEffect, useState } from 'react';
import { notify } from '../../../utils/notify';
import { errorMessage } from '../../../api/http';
import { useConfirm } from '../../../components/ConfirmDialog';

interface Source<T> { list(): Promise<T[]>; remove(id: number): Promise<void> }

/** Rows of a master plus the legacy delete modal ("No" / "Yes. Delete Data"). `error` holds the backend message of a failed load. */
export function useMasterList<T extends { id: number }>(api: Source<T>, deleteTitle: string) {
  const confirm = useConfirm();
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setRows(await api.list());
      setError(null);
    } catch (e) {
      const msg = errorMessage(e, 'Could not load the list');
      setError(msg);
      notify.error(msg);
    } finally {
      setLoading(false);
    }
  }, [api]);
  useEffect(() => { void reload(); }, [reload]);

  const retry = useCallback(() => { setLoading(true); setError(null); void reload(); }, [reload]);

  const remove = async (row: T) => {
    const ok = await confirm({ title: deleteTitle, message: 'Do You Want To Delete This Data?', confirmLabel: 'Yes. Delete Data', cancelLabel: 'No', danger: true });
    if (!ok) return;
    try {
      await api.remove(row.id);
      await reload();
    } catch (e) {
      notify.error(errorMessage(e, 'Could not delete'));
    }
  };

  return { rows, loading, error, reload, retry, remove };
}
