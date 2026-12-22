// V20.1 : lecteur, médias et flux de presse.
const CACHE = 'lepique-v20-1';
const ASSETS = [
  './',
  './index.html',
  './edition.css?v=20.1.1',
  './translation.js?v=20.1.1',
  './translation-worker.js?v=20.1.1',
  './style.css?v=20.1.1',
  './style-light.css?v=20.1.1',
  './src.js?v=20.1.1',
  './refresh-state.js?v=20.1.1',
  './session-loader.js?v=20.1.1',
  './tennis-history.js?v=20.1.1',
  './audit-2026.js?v=20.1.1',
  './audit-espn-2026.js?v=20.1.1',
  './audit-ui.js?v=20.1.1',
  './agenda-model.js?v=20.1.1',
  './calendar.js?v=20.1.1',
  './agenda-ui.js?v=20.1.1',
  './agenda-fetch.js?v=20.1.1',
  './photos.js?v=20.1.1',
  './stats-view.js?v=20.1.1',
  './sports-profiles.js?v=20.1.1',
  './match-details.js?v=20.1.1',
  './version.js?v=20.1.1',
  './event-details.js?v=20.1.1',
  './article-reader.js?v=20.1.1',
  './social-media.js?v=20.1.1',
  './news-view.js?v=20.1.1',
  './verified-program.js?v=20.1.1',
  './verified-extra-v11.js?v=20.1.1',
  './tennis-explorer.js?v=20.1.1',
  './catalog.js?v=20.1.1',
  './profiles.js?v=20.1.1',
  './profile-ui.js?v=20.1.1',
  './favorites-editor.js?v=20.1.1',
  './help-view.js?v=20.1.1',
  './data/catalog-data.js?v=20.1.1',
  './coverage-v11.js?v=20.1.1',
  './rankings-view.js?v=20.1.1',
  './sports-articles.js?v=20.1.1',
  './sports-media.js?v=20.1.1',
  './source-icons.js?v=20.1.1',
  './data/jeu-set-et-maths-bundle.js?v=20.1.1', // Données embarquées, chargées sans fetch JSON.
  './data/press.json',
  './data/jeu-set-et-maths.json', // Dernier relevé vérifié : disponible hors connexion sur Android.
  './icons/sources/ffl.png',
  './icons/sources/jsm.png',
  './icons/sources/franceinfo.png',
  './icons/sources/trashtalk.png',
  './manifest.webmanifest?v=20.1.1',
  './icons/icon.svg?v=20.1.1',
  './icons/favicon.svg?v=20.1.1',
  './icons/favicon-32.png?v=20.1.1',
  './icons/favicon-48.png?v=20.1.1',
  './icons/icon-180.png?v=20.1.1',
  './icons/icon-192.png?v=20.1.1',
  './icons/icon-512.png?v=20.1.1'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Toujours depuis le réseau (pas depuis le cache HTTP) : une icône ou un
    // script remplacé à la même adresse ne doit jamais rester dans l'ancienne version.
    await cache.addAll(ASSETS.map(url => new Request(url, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => (key.startsWith('lepique-') || key.startsWith('mon-sport-')) && key !== CACHE).map(key => caches.delete(key)));
    // Conserver les pages déjà ouvertes sous leur contrôleur actuel : aucun écran ne redémarre.
  })());
});

// Réseau d'abord pour le document et les relevés ; cache d'abord pour les scripts
// et styles versionnés de la PWA. Les pages ouvertes ne sont jamais rechargées.
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const url = new URL(request.url);
    // Scripts et styles versionnés : réponse instantanée depuis le précache.
    // Les documents et fichiers de classement restent en réseau d'abord.
    const versionedAsset=request.mode!=='navigate'&&
      /\.(?:js|css|png|svg|webp|webmanifest)$/i.test(url.pathname);
    if(versionedAsset){
      const saved = await caches.match(request);
      if(saved)return saved;
    }
    try {
      const response = await fetch(request, {cache: 'no-store'});
      if (response.ok) {
        try {
          const cache = await caches.open(CACHE);
          // Ne pas conserver une URL personnelle (?f=...) ou de mise à jour.
          const key=request.mode==='navigate'?new URL('./index.html',self.location.href).href:request;
          await cache.put(key, response.clone());
        } catch { /* Un cache saturé ne doit pas masquer la réponse réseau. */ }
      }
      return response;
    } catch {
      if (request.mode === 'navigate') return (await caches.match('./index.html')) || Response.error();
      const saved = await caches.match(request, {ignoreSearch: true});
      if (saved) return saved;
      return Response.error();
    }
  })());
});
