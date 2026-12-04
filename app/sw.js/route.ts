// Service worker served from /sw.js. The deploy id is baked in, so every deploy is a new SW
// version → the app shows "nova versão disponível". Rules:
//   /api/* and non-GET → never touched (always network, never cached)
//   other origins (Supabase, Gemini, OpenAI) → never touched
//   /_next/static/* and /icons/* → cache-first (hashed / immutable)
//   page navigations → network-first, cached copy offline, else /offline
export const dynamic = 'force-static'

const VERSION = (process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_DEPLOYMENT_ID || 'dev').slice(0, 12)

const SW = `
const VERSION = ${JSON.stringify(VERSION)};
const STATIC = 'static-' + VERSION;
const PAGES = 'pages-' + VERSION;
const PRECACHE = ['/offline', '/study', '/icons/icon-192.png'];

// Precache the offline/study pages AND the /_next/static assets they reference,
// so they still boot when those chunks were never loaded online.
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const pages = await caches.open(PAGES);
    const statics = await caches.open(STATIC);
    for (const path of PRECACHE) {
      try {
        const res = await fetch(path, { cache: 'reload' });
        if (!res.ok) continue;
        await pages.put(path, res.clone());
        if (!(res.headers.get('content-type') || '').includes('text/html')) continue;
        const html = await res.text();
        const assets = [...new Set(html.match(/\\/_next\\/static\\/[^"'\\s)]+/g) || [])];
        await Promise.all(assets.map((a) => statics.match(a).then((hit) => hit || statics.add(a).catch(() => {}))));
      } catch {}
    }
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keep = [STATIC, PAGES];
    for (const k of await caches.keys()) if (!keep.includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data?.type === 'SKIP_WAITING') self.skipWaiting();
  // Study pages listed by the client, so the guides work offline
  if (e.data?.type === 'CACHE_URLS' && Array.isArray(e.data.urls)) {
    const urls = e.data.urls.filter((u) => typeof u === 'string' && u.startsWith('/study'));
    e.waitUntil(caches.open(PAGES).then((c) => Promise.all(urls.map((u) =>
      c.match(u).then((hit) => hit || fetch(u).then((r) => r.ok && c.put(u, r)).catch(() => {}))
    ))));
  }
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname === '/sw.js') return;
  if (req.headers.get('RSC') || url.searchParams.has('_rsc')) return;   // Next client nav → falls back to a full load

  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/')) {
    e.respondWith(caches.open(STATIC).then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone());
      return res;
    }));
    return;
  }

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(PAGES);
      try {
        const res = await fetch(req);
        if (res.ok && res.type === 'basic') c.put(url.pathname, res.clone());
        return res;
      } catch {
        const hit = await c.match(url.pathname);
        if (hit) return hit;
        // Redirect (not serve /offline under another URL — Next would hydrate the wrong route)
        if (url.pathname !== '/offline') return Response.redirect('/offline', 302);
        return (await c.match('/offline')) || Response.error();
      }
    })());
  }
});
`

export function GET() {
  return new Response(SW, {
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Service-Worker-Allowed': '/',
    },
  })
}
