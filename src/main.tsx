import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  if (import.meta.env.DEV) {
    // In dev/preview mode, unregister any previously installed Service Worker and clear stale caches
    // so code changes always appear immediately on reload.
    void navigator.serviceWorker
      .getRegistrations()
      .then((regs) => Promise.all(regs.map((reg) => reg.unregister())))
      .catch(() => undefined);
    if ('caches' in window) {
      void caches
        .keys()
        .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
        .catch(() => undefined);
    }
  } else {
    let reloadedForSwUpdate = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloadedForSwUpdate) return;
      reloadedForSwUpdate = true;
      window.location.reload();
    });

    window.addEventListener('load', () => {
      void navigator.serviceWorker
        .register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => {
          void reg.update().catch(() => undefined);
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
              void reg.update().catch(() => undefined);
            }
          });
        })
        .catch(() => undefined);
    });
  }
}
