importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");

firebase.initializeApp({
    apiKey: "AIzaSyBw_fYOgz0WTrCNMdi8el0DPi3JfAxTr3E",
    authDomain: "songbook-add54.firebaseapp.com",
    projectId: "songbook-add54",
    storageBucket: "songbook-add54.appspot.com",
    messagingSenderId: "633087058549",
    appId: "1:633087058549:web:a9a9a28836b059b6008e3c"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage(function (payload) {
    const data = (payload && payload.data) || {};
    const notification = (payload && payload.notification) || {};
    const title = String(notification.title || data.title || "NJC Belgium").trim() || "NJC Belgium";
    const body = String(notification.body || data.body || "").trim();
    let targetUrl = String(data.url || "./index.html").trim() || "./index.html";
    if (targetUrl.charAt(0) === "#") {
        targetUrl = "./index.html" + targetUrl;
    }
    const options = {
        body: body,
        icon: "logo.png",
        badge: "logo.png",
        data: { url: targetUrl },
        tag: String(data.tag || "njc-push").slice(0, 120) || "njc-push"
    };
    return self.registration.showNotification(title, options);
});

const APP_CACHE = "njc-app-cache-v468sermonshare";
const RUNTIME_CACHE = "njc-runtime-cache-v468sermonshare";

/** Shown in the in-app update dialog for this build (keep in sync when you ship). */
const RELEASE_NOTES_SUMMARY =
    "Sermon sharing now prepares the poster for WhatsApp, includes the pastor, date and listening link, and improves link previews.";

const CORE_ASSETS = [
    "./",
    "./index.html",
    "./styles.css?v=20261031prayervisible1",
    "./njc-redesign.css?v=20261030njc2",
    "./kids-world-v2.css?v=20261030kidsv2p1",
    "./prayer-page-v3.css?v=20261031prayerv3",
    "./sermon-player-v3.css?v=20261031sermonart1",
    "./admin-v5.css?v=20261106adminv5b",
    "./user-auth.js?v=20260531authreset1",
    "./app-modules.js?v=20260610bookpool1",
    "./guest-analytics.js?v=20260608guestmodules1",
    "./prayer-firestore-store.js?v=20261031prayervisible1",
    "./app-shell.js?v=20261106adminv5",
    "./events-engine.js?v=20260830sermonsharebtns1",
    "./community-celebrations.js?v=20260411celemember",
    "./home-page.js?v=20261030njc2",
    "./events-page.js?v=20260414feedprobe1",
    "./sermons-page.js?v=20261227sermonshare1",
    "./bible-page.js?v=20260618actstamil1",
    "./songbook-page.js?v=20260325u4",
    "./contact-page.js?v=20261031prayerv3",
    "./daily-bread-page.js?v=20260617dailybread1",
    "./newsletter-page.js?v=20260531sharelang1",
    "./admin-trivia.js?v=20261106adminv5",
    "./admin-dashboard-page.js?v=20261106adminv5",
    "./admin-modules-page.js?v=20261106adminv5",
    "./admin-user-access-page.js?v=20261106adminv5",
    "./admin-users-page.js?v=20261106adminv5",
    "./admin-v5.js?v=20261106adminv5b",
    "./admin-extras.js?v=20261106adminv5",
    "./admin-mailbox-page.js?v=20260318de",
    "./profile-page.js?v=20261106adminv5",
    "./celebration-wish-thread.js?v=20260606celebwishesvisible1",
    "./celebrations-page.js?v=20260411celeguest",
    "./chat-page.js?v=20260607chatpurge1",
    "./testimony-page.js?v=20260531sharelang1",
    "./spa-router.js?v=20261106adminv5",
    "./book-shelf-page.js?v=20260610kidslibrary1",
    "./books.json?v=20260331bsfile1",
    "./achievement-bonus.js?v=20260324u1",
    "./kids-audio-page.js?v=20260610kidsaudio1",
    "./kids-page.js?v=20260610kidsworld1",
    "./kids-world-v2.js?v=20261030kidsv2p1",
    "./user-achievements-page.js?v=20260415moduletrivia",
    "./site.webmanifest?v=20261030njc1",
    "./logo.png?v=20260318de",
    "./achievements-banner.jpg?v=20260331achimg1",
    "./admin-banner.jpg?v=20260411cb1",
    "./archive-banner.jpg?v=20260331achimg1",
    "./bible-reader-banner.jpg?v=20260411cb1",
    "./chat-banner.jpg?v=20260411cb1",
    "./daily-verse-banner.jpg?v=20260411cb1",
    "./daily-bread-banner.jpg?v=20260330img1",
    "./events-banner.jpg?v=20260428ev1",
    "./mailbox-banner.jpg?v=20260411cb1",
    "./prayer-banner.jpg?v=20260329m1",
    "./reading-plan-banner.jpg?v=20260411cb1",
    "./sermons-banner.jpg?v=20260411cb1",
    "./settings-banner.jpg?v=20260411cb1",
    "./songbook-banner.jpg?v=20260411cb1",
    "./trivia-banner.jpg?v=20260411cb1",
    "./announcements.json"
];

function isCacheableResponse(response) {
    return Boolean(response) && (response.ok || response.type === "opaque");
}

function staleWhileRevalidate(request) {
    return caches.match(request).then(function (cached) {
        const networkFetch = fetch(request)
            .then(function (response) {
                if (isCacheableResponse(response)) {
                    caches.open(RUNTIME_CACHE).then(function (cache) {
                        cache.put(request, response.clone());
                    });
                }
                return response;
            })
            .catch(function () {
                return cached;
            });
        return cached || networkFetch;
    });
}

/** GitHub JSON feeds (sermons, events, announcements, bible JSON, etc.): prefer network so edits show quickly. */
function isGithubJsonFeedUrl(url) {
    if (!url || url.origin !== "https://raw.githubusercontent.com") {
        return false;
    }
    var p = String(url.pathname || "").toLowerCase();
    return p.endsWith(".json");
}

function networkFirstThenCache(request) {
    return fetch(request)
        .then(function (response) {
            if (isCacheableResponse(response)) {
                caches.open(RUNTIME_CACHE).then(function (cache) {
                    cache.put(request, response.clone());
                });
            }
            return response;
        })
        .catch(function () {
            return caches.match(request);
        });
}

self.addEventListener("message", function (event) {
    if (!event || !event.data) {
        return;
    }
    if (event.data.type === "SKIP_WAITING") {
        self.skipWaiting();
        return;
    }
    if (event.data.type === "GET_APP_CACHE_VERSION" && event.ports && event.ports[0]) {
        try {
            event.ports[0].postMessage({
                type: "APP_CACHE_VERSION",
                version: APP_CACHE,
                releaseNotes: RELEASE_NOTES_SUMMARY
            });
        } catch (e) {
            return null;
        }
    }
});

self.addEventListener("install", function (event) {
    // Do not call skipWaiting() here. If we did, the new worker would activate
    // immediately, controllerchange would fire, and the app would hide the
    // "Update available" dialog before the user taps "Update now". Activation
    // is triggered only by SKIP_WAITING from the page (see message listener).
    event.waitUntil(
        caches.open(APP_CACHE).then(function (cache) {
            return cache.addAll(CORE_ASSETS);
        })
    );
});

self.addEventListener("activate", function (event) {
    event.waitUntil(
        caches.keys().then(function (keys) {
            return Promise.all(keys.map(function (key) {
                if (key !== APP_CACHE && key !== RUNTIME_CACHE) {
                    return caches.delete(key);
                }
                return null;
            }));
        }).then(function () {
            return self.clients.claim();
        })
    );
});

self.addEventListener("fetch", function (event) {
    if (!event.request || event.request.method !== "GET") {
        return;
    }

    const url = new URL(event.request.url);
    const isSameOrigin = url.origin === self.location.origin;
    const isRemoteData = url.origin === "https://raw.githubusercontent.com";
    const isMantleDb = url.origin === "https://mantledb.sh";
    const isFirebaseJs = url.origin === "https://www.gstatic.com" && url.pathname.indexOf("/firebasejs/") === 0;
    const isImgBb = url.origin === "https://i.ibb.co";

    if (event.request.mode === "navigate") {
        var navPath = String(url.pathname || "").toLowerCase();
        if (navPath.indexOf("/share/sermon/") === 0) {
            event.respondWith(fetch(event.request));
            return;
        }
        event.respondWith(
            fetch(event.request)
                .then(function (response) {
                    if (isCacheableResponse(response)) {
                        caches.open(RUNTIME_CACHE).then(function (cache) {
                            cache.put(event.request, response.clone());
                        });
                    }
                    return response;
                })
                .catch(function () {
                    return caches.match(event.request).then(function (cachedPage) {
                        return cachedPage || caches.match("./index.html");
                    });
                })
        );
        return;
    }

    if (isSameOrigin && String(url.pathname || "").indexOf("/api/") === 0) {
        event.respondWith(fetch(event.request));
        return;
    }

    if (isRemoteData && isGithubJsonFeedUrl(url)) {
        event.respondWith(networkFirstThenCache(event.request));
        return;
    }

    if (isMantleDb && String(url.pathname || "").toLowerCase().endsWith("/entries")) {
        event.respondWith(fetch(event.request));
        return;
    }
    if (isSameOrigin || isRemoteData || isMantleDb || isFirebaseJs || isImgBb) {
        event.respondWith(staleWhileRevalidate(event.request));
    }
});

self.addEventListener("notificationclick", function (event) {
    event.notification.close();
    const scopeBaseUrl = (self.registration && self.registration.scope)
        ? self.registration.scope
        : self.location.href;
    const targetUrl = (event.notification && event.notification.data && event.notification.data.url)
        ? new URL(event.notification.data.url, scopeBaseUrl).href
        : new URL("./index.html", scopeBaseUrl).href;

    event.waitUntil(
        self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (clientsArr) {
            const normalizedScope = new URL(scopeBaseUrl).href;
            for (let i = 0; i < clientsArr.length; i += 1) {
                if (clientsArr[i].url === targetUrl && "focus" in clientsArr[i]) {
                    return clientsArr[i].focus();
                }
                if (clientsArr[i].url.indexOf(normalizedScope) === 0) {
                    if ("navigate" in clientsArr[i]) {
                        return clientsArr[i].navigate(targetUrl).then(function () {
                            return clientsArr[i].focus();
                        });
                    }
                    if ("focus" in clientsArr[i]) {
                        return clientsArr[i].focus();
                    }
                }
            }
            if (self.clients.openWindow) {
                return self.clients.openWindow(targetUrl);
            }
            return null;
        })
    );
});
