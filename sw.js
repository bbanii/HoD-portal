const CACHE_NAME = 'hod-app-v1';
const STATIC_ASSETS = [
  './',
  './index.html',
  './dashboard.html',
  './login.html',
  './hod.css',
  './course-search.css',
  './mobile.css',
  './pwa.css',
  './hod.js',
  './hod-auth.js',
  './hod-init.js',
  './hod-login.js',
  './pwa-init.js',
  './Logo2.jpg',
  './favicon.ico',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/webfonts/fa-solid-900.woff2'
];

const API_CACHE_NAME = 'hod-api-cache-v1';
const API_BASE_URL = 'https://department-mangement-system-97wj.onrender.com/api';

// Install event - cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        // Cache files one by one to handle failures gracefully
        return Promise.all(
          STATIC_ASSETS.map(url => {
            return cache.add(url).catch(error => {
              console.error(`Failed to cache ${url}:`, error);
              // Continue with other files even if one fails
              return Promise.resolve();
            });
          })
        );
      })
      .then(() => {
        console.log('All available static assets have been cached');
      })
      .catch(error => {
        console.error('Service Worker installation failed:', error);
      })
  );
  
  // Force the waiting service worker to become the active service worker
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME && cacheName !== API_CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Helper function to check if a request is an API call
function isApiRequest(url) {
  return url.startsWith(API_BASE_URL);
}

// Helper function to determine if a response should be cached
function shouldCacheResponse(response) {
  // Only cache successful responses
  if (!response.ok) return false;

  // Check content type
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return true;
  }

  return false;
}

// Fetch event - handle offline functionality
self.addEventListener('fetch', (event) => {
  const request = event.request;

  // Handle API requests differently
  if (isApiRequest(request.url)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Clone the response as it can only be consumed once
          const responseToCache = response.clone();

          // Cache the response if appropriate
          if (shouldCacheResponse(response)) {
            caches.open(API_CACHE_NAME).then((cache) => {
              cache.put(request, responseToCache);
            });
          }

          return response;
        })
        .catch(() => {
          // If offline, try to get from cache
          return caches.match(request);
        })
    );
  } else {
    // For non-API requests, prefer cache but fall back to network
    event.respondWith(
      caches.match(request).then((response) => {
        return (
          response ||
          fetch(request).then((response) => {
            // Clone and cache new resources
            if (shouldCacheResponse(response)) {
              const responseToCache = response.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(request, responseToCache);
              });
            }
            return response;
          })
        );
      })
    );
  }
});