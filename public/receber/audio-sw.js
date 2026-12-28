// Only handles incoming audio navigations. No caching of app pages or streams.
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("fetch", event => {
  const req = event.request;
  const url = new URL(req.url);
  if (url.origin === self.location.origin && url.pathname === "/receber/audio" &&
      req.method === "POST" && req.mode === "navigate") {
    event.respondWith(receive(req));
  }
});

function go(status) {
  return Response.redirect(new URL("/biblioteca#entrada-" + status, self.location.origin), 303);
}

async function receive(req) {
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "none" && site !== "same-origin") return go("invalido");
  try {
    const data = await req.formData();
    const files = data.getAll("audios");
    if (!files.length || files.some(f => !(f instanceof File) || !f.size ||
        f.size > 500 * 1024 * 1024 ||
        !(/^audio\//i.test(f.type) || /\.(mp3|wav|m4a|aac|ogg|flac|webm|opus)$/i.test(f.name)))) {
      return go("invalido");
    }
    const ticket = crypto.randomUUID();
    await new Promise((resolve, reject) => {
      const open = indexedDB.open("bluana-audio-inbox", 1);
      open.onupgradeneeded = () => {
        const store = open.result.createObjectStore("files", { keyPath: "id" });
        store.createIndex("owner", "owner");
        store.createIndex("expires", "expires");
      };
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const tx = db.transaction("files", "readwrite");
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
        const store = tx.objectStore("files");
        const now = Date.now();
        for (const file of files) store.add({
          id: crypto.randomUUID(), owner: "pending:" + ticket, file,
          created: now, expires: now + 86400000,
        });
        db.close();
      };
    });
    return go(ticket);
  } catch {
    return go("falha");
  }
}
