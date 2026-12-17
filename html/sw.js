/* 页面缓存 */
var CACHE_NAME = 'lingnan-static-v9';

self.addEventListener('install', function (event) {
    self.skipWaiting();
});

self.addEventListener('activate', function (event) {
    event.waitUntil(
        caches.keys().then(function (keys) {
            return Promise.all(keys.filter(function (key) {
                return key !== CACHE_NAME;
            }).map(function (key) {
                return caches.delete(key);
            }));
        }).then(function () {
            return self.clients.claim();
        })
    );
});

function staleWhileRevalidate(request) {
    return caches.match(request).then(function (cached) {
        var fresh = fetch(request).then(function (response) {
            var copy = response.clone();
            caches.open(CACHE_NAME).then(function (cache) {
                cache.put(request, copy);
            });
            return response;
        }).catch(function () {
            return cached;
        });
        return cached || fresh;
    });
}

function cacheFirst(request) {
    return caches.match(request).then(function (cached) {
        if (cached) {
            return cached;
        }
        return fetch(request).then(function (response) {
            var copy = response.clone();
            if (response.ok) {
                caches.open(CACHE_NAME).then(function (cache) {
                    cache.put(request, copy);
                });
            }
            return response;
        });
    });
}

self.addEventListener('fetch', function (event) {
    var request = event.request;
    if (request.method !== 'GET') {
        return;
    }

    var url = new URL(request.url);
    if (url.origin !== self.location.origin) {
        return;
    }

    // 视频保持在线播放
    if (/\.mp4$/i.test(url.pathname)) {
        return;
    }

    if (request.mode === 'navigate') {
        event.respondWith(staleWhileRevalidate(request));
        return;
    }

    if (/\.(css|js)$/i.test(url.pathname)) {
        event.respondWith(staleWhileRevalidate(request));
        return;
    }

    if (/\.(jpg|jpeg|png|webp)$/i.test(url.pathname)) {
        event.respondWith(cacheFirst(request));
    }
});
