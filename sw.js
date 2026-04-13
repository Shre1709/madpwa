const staticCacheName = 'foodie-v1';
const dynamicCacheName = 'foodie-dynamic-v1';

const assets = [
  './',
  './index.html',
  './css/styles.css',
  './js/app.js',
  './manifest.json',
  'https://cdnjs.cloudflare.com/ajax/libs/materialize/1.0.0/css/materialize.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/materialize/1.0.0/js/materialize.min.js',
  'https://fonts.googleapis.com/icon?family=Material+Icons',
  'https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600&display=swap'
];

// Install Event - Caching App Shell
self.addEventListener('install', evt => {
  console.log('%c 🔧 SW: Installing Assets', 'color: #fdcb6e; font-weight: bold');
  evt.waitUntil(
    caches.open(staticCacheName).then(cache => {
      console.log('%c ✓ Cached assets', 'color: #00b894');
      return cache.addAll(assets).catch(err => {
        console.warn('%c ⚠ Some assets failed to cache (may be normal for CDN): ', 'color: #ffa502', err);
        // Cache what we can, don't fail on external CDN
        return cache.addAll(assets.filter(a => !a.includes('http')));
      });
    })
  );
  self.skipWaiting();
});

// Activate Event - Cleaning old caches
self.addEventListener('activate', evt => {
  console.log('%c ✓ SW: Activated & Ready', 'color: #0984e3; font-weight: bold');
  evt.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(keys
        .filter(key => key !== staticCacheName && key !== dynamicCacheName)
        .map(key => {
          console.log('%c Deleting old cache:', 'color: #d63031', key);
          return caches.delete(key);
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch Event - Offline Support with smart caching
self.addEventListener('fetch', evt => {
  // Skip non-GET requests
  if (evt.request.method !== 'GET') {
    return;
  }

  // Network first for API calls, cache first for assets
  const isApi = evt.request.url.includes('/api');
  
  if (isApi) {
    evt.respondWith(networkFirst(evt.request));
  } else {
    evt.respondWith(cacheFirst(evt.request));
  }
});

// Network first strategy: fetch from network, fall back to cache
function networkFirst(request) {
  return fetch(request)
    .then(response => {
      // Cache successful responses
      if (response && response.status === 200) {
        const clonedResponse = response.clone();
        caches.open(dynamicCacheName).then(cache => {
          cache.put(request, clonedResponse);
        });
      }
      return response;
    })
    .catch(() => {
      return caches.match(request)
        .then(cachedResponse => cachedResponse || createOfflineResponse());
    });
}

// Cache first strategy: use cache, fall back to network
function cacheFirst(request) {
  return caches.match(request)
    .then(cachedResponse => {
      if (cachedResponse) {
        return cachedResponse;
      }
      
      return fetch(request)
        .then(response => {
          // Cache successful responses for future use
          if (response && response.status === 200) {
            const clonedResponse = response.clone();
            caches.open(dynamicCacheName).then(cache => {
              cache.put(request, clonedResponse);
            });
          }
          return response;
        })
        .catch(() => createOfflineResponse());
    });
}

// Fallback for offline responses
function createOfflineResponse() {
  return new Response(
    '<html><body><h1>You are offline</h1><p>Please check your internet connection</p></body></html>',
    { 
      headers: { 'Content-Type': 'text/html' },
      status: 503,
      statusText: 'Service Unavailable'
    }
  );
}