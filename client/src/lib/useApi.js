import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

/** Fetches `path` on mount (and whenever it changes). Returns { data, loading, error, reload, setData }. */
export function useApi(path, { auth = true, initial = null } = {}) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(Boolean(path));
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    setError('');
    try {
      setData(await api.get(path, { auth }));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [path, auth]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, loading, error, reload, setData };
}
