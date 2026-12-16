
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errorMessage } from '../services/api.js';

export function useApi(path, { poll = 0, cache = 'default' } = {}) {
  const [state, setState] = useState({
    data: null,
    loading: Boolean(path),
    error: '',
  });

  const mountedRef = useRef(false);
  const requestIdRef = useRef(0);

  const load = useCallback(async () => {
    if (!path) return null;

    const requestId = ++requestIdRef.current;

    try {
      const r = await api(path, { cache });

      if (
        mountedRef.current &&
        requestId === requestIdRef.current
      ) {
        setState((previous) => ({
          data: r.ok ? r.data : previous.data,
          loading: false,
          error: r.ok ? '' : errorMessage(r.data),
        }));
      }

      return r;
    } catch (err) {
      if (
        mountedRef.current &&
        requestId === requestIdRef.current
      ) {
        setState((previous) => ({
          ...previous,
          loading: false,
          error: err?.message || 'Unable to load data.',
        }));
      }

      return { ok: false, data: err };
    }
  }, [path, cache]);

  useEffect(() => {
    mountedRef.current = true;

    setState((previous) => ({
      ...previous,
      loading: Boolean(path),
      error: '',
    }));

    if (path) {
      load();
    }

    if (!poll || !path) {
      return () => {
        mountedRef.current = false;
        requestIdRef.current += 1;
      };
    }

    const intervalId = setInterval(() => {
      if (!document.hidden) {
        load();
      }
    }, poll);

    return () => {
      clearInterval(intervalId);
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, [load, path, poll]);

  return {
    ...state,
    reload: load,
  };
}
