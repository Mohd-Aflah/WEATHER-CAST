import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Connect, Plugin } from 'vite';
import { demoResponse } from './demo-data';

/** Emits /sw.js with the list of built files, so the app opens offline. */
export function serviceWorker(): Plugin {
  return {
    name: 'weathercast-service-worker',
    apply: 'build',
    generateBundle(_, bundle) {
      const files = Object.keys(bundle)
        // The 3D globe is ~1.8 MB: it's saved when Home is first opened instead of up front.
        .filter((f) => f.startsWith('assets/') && !f.includes('InteractiveGlobe'))
        .map((f) => `/${f}`)
        .sort();
      const template = readFileSync(new URL('./sw.js', import.meta.url), 'utf8');
      const version = createHash('sha256').update(template + Object.keys(bundle).sort().join()).digest('hex').slice(0, 12);
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: template
          .replace("'wc-app-__VERSION__'", `'wc-app-${version}'`)
          .replace('= __PRECACHE__', `= ${JSON.stringify(['/', '/favicon.svg', '/manifest.json', ...files])}`),
      });
    },
  };
}

/** `npm run demo`: answers weather requests with generated sample data, so no API key is needed. */
export function demoApi(): Plugin {
  const handler: Connect.NextHandleFunction = (req, res, next) => {
    if (!req.url?.startsWith('/demo-api/')) return next();
    const { status, body } = demoResponse(new URL(req.url, 'http://localhost'), Date.now());
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(body));
  };
  return {
    name: 'weathercast-demo-api',
    configureServer: (server) => void server.middlewares.use(handler),
    configurePreviewServer: (server) => void server.middlewares.use(handler),
  };
}
