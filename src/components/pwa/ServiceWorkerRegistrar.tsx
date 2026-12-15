'use client';

import { useEffect } from 'react';

export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    let isMounted = true;
    const register = async () => {
      try {
        await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      } catch {
        // Ignore SW registration failure in restricted/headless contexts
        if (!isMounted) return;
      }
    };

    void register();
    return () => {
      isMounted = false;
    };
  }, []);

  return null;
}
