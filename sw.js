var CACHE = "portal-designacoes-v65";
/* Sem internet depois de aberto/instalado (Camargo, 26/12/2026):
   guarda o aplicativo inteiro na instalação e abre dele quando a
   rede falha. Os dados e o que foi mexido sem subir ficam no
   aparelho (localStorage da página) e sincronizam quando a
   internet voltar. */
var ARQUIVOS = ["./", "index.html", "estilo.css?v=65", "lista-discursos.js?v=61", "congregacoes-regiao.js?v=58", "publicacoes.js?v=43", "discursos.js?v=61", "cadastro.js?v=45", "calendario.js?v=46", "limpeza.js?v=47", "nvmc.js?v=48", "mecanica.js?v=49", "recortar.js?v=65", "som.js?v=65", "manifest.webmanifest",
  "assets/S-38_T.pdf", "assets/pwa/icone-192.png",
  "assets/pwa/icone-512.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(ARQUIVOS);
  }).catch(function () {}).then(function () {
    return self.skipWaiting();
  }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) {
    if (r.ok) {
      var copia = r.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copia); });
    }
    return r;
  }).catch(function () {
    return caches.match(e.request).then(function (hit) {
      if (hit) return hit;
      if (e.request.mode === "navigate") return caches.match("index.html");
      return Response.error();
    });
  }));
});
