import { useEffect, useState } from 'react';
import { listHackathons } from '../../api/hackathons.js';
import { cacheHackathonList, getCachedHackathonList, isCacheFallbackError } from './hackathonCache.js';

export default function useHackathons(query, admin, revision) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  useEffect(() => {
    const controller = new AbortController();
    const params = Object.fromEntries(query);
    setState({ data: null, loading: true, error: '' });
    listHackathons(params, admin, controller.signal).then(data => {
      if (controller.signal.aborted) return;
      if (!admin) cacheHackathonList(params, data);
      setState({ data, loading: false, error: '' });
    }).catch(error => {
      if (controller.signal.aborted) return;
      if (!admin && isCacheFallbackError(error)) {
        const cached = getCachedHackathonList(params);
        if (cached) {
          setState({ data: cached.data, loading: false, error: '', fromCache: true, cachedAt: cached.savedAt });
          return;
        }
      }
      setState({ data: null, loading: false, error: error.response?.data?.message || 'Không thể kết nối máy chủ.' });
    });
    return () => controller.abort();
  }, [query, admin, revision]);
  return state;
}
