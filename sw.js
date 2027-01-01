var CACHE = "portal-designacoes-v76";
/* Sem internet depois de aberto/instalado (Camargo, 26/12/2026):
   guarda o aplicativo inteiro na instalação e abre dele quando a
   rede falha. Os dados e o que foi mexido sem subir ficam no
   aparelho (localStorage da página) e sincronizam quando a
   internet voltar. */
var ARQUIVOS = ["./", "index.html", "estilo.css?v=76", "lista-discursos.js?v=61", "congregacoes-regiao.js?v=58", "publicacoes.js?v=43", "discursos.js?v=61", "visual.js?v=76", "cadastro.js?v=72", "calendario.js?v=46", "limpeza.js?v=47", "nvmc.js?v=48", "mecanica.js?v=49", "recortar.js?v=76", "som.js?v=69", "acessos.js?v=76", "manifest.webmanifest",
  "assets/S-38_T.pdf", "assets/pwa/icone-192.png",
  "assets/pwa/icone-512.png", "assets/icones/icone-sol.png", "assets/icones/icone-lua.png", "assets/icones/icone-campo.png", "assets/icones/icone-publicadores.png", "assets/icones/icone-programacao.png", "assets/icones/icone-ajustes.png", "assets/icones/icone-relatorios.png", "assets/icones/icone-grupos.png", "assets/icones/icone-painel.png", "assets/icones/icone-pedidos.png", "assets/icones/icone-territorios.png", "assets/bonequinhos/anciao.png", "assets/bonequinhos/servo.png", "assets/bonequinhos/pioneiro.png", "assets/bonequinhos/pioneira.png", "assets/bonequinhos/publicador.png", "assets/bonequinhos/publicadora.png", "assets/bonequinhos/nao-batizado.png", "assets/bonequinhos/nao-batizada.png"];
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


/* Aviso pop-up da quadra (prévia T1 Q1, 31/12/2026): tocar no
   aviso abre somente a imagem do cartãozinho guardada em
   data.url, sem passar pelo Portal e sem pedir login. */
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var destino = e.notification.data && e.notification.data.url
    ? e.notification.data.url : "./";
  e.waitUntil(self.clients.openWindow(destino));
});
