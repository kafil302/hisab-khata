// হিসাবখাতা — Service Worker
// ক্যাশ ভার্সন বাড়ালে পুরনো ক্যাশ মুছে নতুন ফাইল লোড হবে
const CACHE_NAME = "hisab-khata-cache-v1";

const ASSETS_TO_CACHE = [
  "./",
  "./index.html",
  "./css/style.css",
  "./js/app.js",
  "./js/github-backup.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-180.png"
];

// ইনস্টল ধাপ: সব দরকারি ফাইল ক্যাশে রাখা
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

// অ্যাক্টিভেশন ধাপ: পুরনো ক্যাশ মুছে ফেলা
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// ফেচ ধাপ: cache-first, ব্যর্থ হলে নেটওয়ার্ক, তাও ব্যর্থ হলে অফলাইন ফলব্যাক
self.addEventListener("fetch", (event) => {
  // শুধু GET রিকোয়েস্ট হ্যান্ডল করা হবে (Google/GitHub API কল বাদে)
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  // থার্ড-পার্টি (গুগল সাইন-ইন, গিটহাব API) রিকোয়েস্ট ক্যাশ না করে সরাসরি নেটওয়ার্কে পাঠানো
  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return response;
        })
        .catch(() => caches.match("./index.html"));
    })
  );
});
