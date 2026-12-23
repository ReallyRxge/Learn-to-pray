// Keeps the app working offline. Pages load from the network when online,
// so updates arrive straight away; the saved copy is used when there is no signal.
const CACHE = 'learn-to-pray-v1.6.0';
const AUDIO = 'learn-to-pray-audio-1';
const FILES = ['./', './index.html', './manifest.webmanifest', './apple-touch-icon.png', './icon-192.png', './icon-512.png',
  './fonts/amiri-arabic-400-normal.woff2', './fonts/amiri-arabic-700-normal.woff2',
  './fonts/plus-jakarta-sans-latin-400-normal.woff2', './fonts/plus-jakarta-sans-latin-500-normal.woff2',
  './fonts/plus-jakarta-sans-latin-700-normal.woff2', './fonts/plus-jakarta-sans-latin-800-normal.woff2'];
const AUDIO_FILES = ["./audio/w/takbir-0.mp3", "./audio/w/thana-0.mp3", "./audio/w/thana-1.mp3", "./audio/w/thana-2.mp3", "./audio/w/thana-3.mp3", "./audio/w/taawwudh-0.mp3", "./audio/w/taawwudh-1.mp3", "./audio/w/ruku-0.mp3", "./audio/w/rise-0.mp3", "./audio/w/rise-1.mp3", "./audio/w/sujood-0.mp3", "./audio/w/between-0.mp3", "./audio/w/tashahhud-0.mp3", "./audio/w/tashahhud-1.mp3", "./audio/w/tashahhud-2.mp3", "./audio/w/tashahhud-3.mp3", "./audio/w/tashahhud-4.mp3", "./audio/w/salawat-0.mp3", "./audio/w/salawat-1.mp3", "./audio/w/salawat-2.mp3", "./audio/w/salawat-3.mp3", "./audio/w/salawat-4.mp3", "./audio/w/salawat-5.mp3", "./audio/w/salam-0.mp3", "./audio/s/001001.mp3", "./audio/s/001002.mp3", "./audio/s/001003.mp3", "./audio/s/001004.mp3", "./audio/s/001005.mp3", "./audio/s/001006.mp3", "./audio/s/001007.mp3", "./audio/s/112001.mp3", "./audio/s/112002.mp3", "./audio/s/112003.mp3", "./audio/s/112004.mp3", "./audio/s/108001.mp3", "./audio/s/108002.mp3", "./audio/s/108003.mp3", "./audio/s/103001.mp3", "./audio/s/103002.mp3", "./audio/s/103003.mp3", "./audio/s/113001.mp3", "./audio/s/113002.mp3", "./audio/s/113003.mp3", "./audio/s/113004.mp3", "./audio/s/113005.mp3", "./audio/s/114001.mp3", "./audio/s/114002.mp3", "./audio/s/114003.mp3", "./audio/s/114004.mp3", "./audio/s/114005.mp3", "./audio/s/114006.mp3"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))
    .then(() => caches.open(AUDIO)).then(c => Promise.all(AUDIO_FILES.map(u => c.match(u).then(hit => hit || c.add(u).catch(() => {})))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== AUDIO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Recordings: saved copy first (they don't change), with byte-range replies so iPhone can play them.
async function audio(req) {
  const c = await caches.open(AUDIO);
  let res = await c.match(req.url);
  if (!res) {
    res = await fetch(req.url);
    if (res.ok) c.put(req.url, res.clone());
  }
  const range = req.headers.get('range');
  if (!range || !res.ok) return res;
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  const start = m[1] ? +m[1] : 0, end = m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), { status: 206, headers: {
    'Content-Type': 'audio/mpeg', 'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`,
    'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin === location.origin && url.pathname.includes('/audio/') && url.pathname.endsWith('.mp3')) {
    e.respondWith(audio(e.request).catch(() => new Response('', { status: 404 })));
    return;
  }
  const own = url.origin === location.origin;
  e.respondWith(
    fetch(e.request, own ? { cache: 'no-cache' } : {})
      .then(res => {
        if (res.ok && res.status === 200) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {}); }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
