import { useEffect, useState } from 'react';
export default function usePersonalData(load) {
  const [state, setState] = useState({ loading: true });
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setState({ loading: true });
    load(controller.signal).then(data => { if (!controller.signal.aborted) setState({ data }); }).catch(error => {
      if (!controller.signal.aborted) setState({ error: error.response?.data?.message || 'Không thể kết nối máy chủ.' });
    });
    return () => controller.abort();
  }, [load, revision]);
  return [state, () => setRevision(value => value + 1)];
}
