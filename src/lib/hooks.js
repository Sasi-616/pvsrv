import { useEffect, useState, useCallback } from 'react';
import { cachedGet, api } from './api.js';

/** Loads a public API path: { data, error, loading }. Pass null to skip. */
export function useApi(path, { fresh = false } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(path) });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!path) { setState({ data: null, error: null, loading: false }); return; }
    let live = true;
    setState(s => ({ ...s, loading: true, error: null }));
    (fresh ? api(path) : cachedGet(path))
      .then(data => live && setState({ data, error: null, loading: false }))
      .catch(error => live && setState({ data: null, error, loading: false }));
    return () => { live = false; };
  }, [path, fresh, tick]);
  const reload = useCallback(() => setTick(t => t + 1), []);
  return { ...state, reload };
}

/** Sets the browser tab title and description for the current page. */
export function usePageMeta(title, description) {
  useEffect(() => {
    document.title = title ? `${title} | Mr. PVS Ravindra Varma` : 'PVS Ravindra Varma | Senior HR Leader, Author & Keynote Speaker';
    const meta = document.querySelector('meta[name="description"]');
    if (meta && description) meta.setAttribute('content', description);
  }, [title, description]);
}
