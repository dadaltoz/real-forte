/* Quórum · faz o app abrir sem internet.
   - Arquivos do próprio app: busca a versão nova na rede; sem rede, usa a cópia guardada.
   - Bibliotecas da nuvem (Firebase, em gstatic.com): usa a cópia guardada e atualiza por trás.
   - Todo o resto (IA, banco da nuvem) passa direto, sem cópia.
   Ao publicar uma versão nova do app, não precisa mexer aqui: a rede sempre vem primeiro. */
const CACHE = "quorum-v1";
const ARQUIVOS = ["./", "./index.html", "./manifest.webmanifest", "./icone-180.png", "./icone-192.png", "./icone-512.png"];

self.addEventListener("install", (ev) => {
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (ev) => {
  ev.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (ev) => {
  const req = ev.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    ev.respondWith(fetch(req).then((resp) => {
      if (resp.ok) { const copia = resp.clone(); caches.open(CACHE).then((c) => c.put(req, copia)); }
      return resp;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match("./index.html"))));
    return;
  }
  if (url.hostname === "www.gstatic.com" && url.pathname.startsWith("/firebasejs/")) {
    ev.respondWith(caches.open(CACHE).then((c) => c.match(req).then((guardado) => {
      const rede = fetch(req).then((resp) => { if (resp.ok) c.put(req, resp.clone()); return resp; }).catch(() => guardado);
      return guardado || rede;
    })));
  }
});
