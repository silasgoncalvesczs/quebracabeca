// Modo offline: com rede, busca a versão publicada; sem rede ou com rede lenta, usa a cópia guardada.
const PREFIXO = "quebra-cabeca-", CACHE = PREFIXO + "v1", ESPERA = 3000;
const ARQUIVOS = [
  "./", "css/estilo.css", "icone.svg", "manifest.webmanifest",
  "icones/apple-180.png", "icones/icone-192.png", "icones/icone-512.png", "icones/mascara-512.png",
  "js/armazenamento.js",
  "js/cenas.js",
  "js/corte.js",
  "js/desenho.js",
  "js/entrada.js",
  "js/jogo.js",
  "js/main.js",
  "js/partida.js",
  "js/pwa.js",
  "js/robo.js",
  "js/sons.js",
  "js/util.js",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  // em usuario.github.io, outros projetos dividem o mesmo espaço: só apaga o que é deste jogo
  e.waitUntil(caches.keys().then((L) => Promise.all(L.filter((k) => k.startsWith(PREFIXO) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url), base = self.registration.scope;
  if (e.request.method !== "GET" || !url.href.startsWith(base)) return;
  const caminho = url.origin + url.pathname, chave = caminho === base + "index.html" ? base : caminho;
  if (!ARQUIVOS.some((a) => new URL(a, base).href === chave)) return;
  const rede = fetch(e.request, { cache: "no-cache" }).then(async (r) => {
    if (r.ok) await (await caches.open(CACHE)).put(chave, r.clone());
    return r;
  });
  e.waitUntil(rede.catch(() => {}));
  e.respondWith(responder(rede, chave));
});
async function responder(rede, chave) {
  const guardado = await (await caches.open(CACHE)).match(chave);
  if (!guardado) return rede;
  return Promise.race([rede.then((r) => (r.ok ? r : guardado), () => guardado), new Promise((ok) => setTimeout(ok, ESPERA, guardado))]);
}
