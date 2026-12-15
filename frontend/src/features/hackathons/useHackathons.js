import { useEffect, useState } from 'react';
import { listHackathons } from '../../api/hackathons.js';
export default function useHackathons(query, admin, revision) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  useEffect(() => {
    const controller = new AbortController();
    setState({ data: null, loading: true, error: '' });
    listHackathons(Object.fromEntries(query), admin, controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ data, loading: false, error: '' });
    }).catch(error => {
      if (!controller.signal.aborted) setState({ data: null, loading: false, error: error.response?.data?.message || 'Không thể kết nối máy chủ.' });
    });
    return () => controller.abort();
  }, [query, admin, revision]);
  return state;
}
