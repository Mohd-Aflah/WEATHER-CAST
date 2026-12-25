import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// After a new release, a tab that was left open asks for page files that no longer exist.
// Reload once to pick up the new version (the timestamp prevents a reload loop).
window.addEventListener('vite:preloadError', (event) => {
  const KEY = 'wc-reloaded-at';
  try {
    if (!navigator.onLine || Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < 60_000) return;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return; // no storage → let the error boundary handle it
  }
  event.preventDefault();
  window.location.reload();
});

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Offline support is optional; the app works without it.
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
