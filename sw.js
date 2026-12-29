// Modo offline. Os arquivos do site são guardados em conjuntos completos, e cada página usa um só conjunto,
// para nunca misturar arquivos de duas versões. A lista do que guardar está em arquivos.json.
const PREFIXO = "quebra-cabeca-", INDICE = PREFIXO + "indice", ESPERA = 3000, LIMITE = 60000;
const BASE = self.registration.scope, CHAVE_INDICE = BASE + "conjunto-atual";
const paginas = new Map(); // página aberta -> conjunto que ela usa
let renovando = null;

self.addEventListener("install", (e) => e.waitUntil(renovar()));
self.addEventListener("activate", (e) => e.waitUntil(limpar()));

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || !url.href.startsWith(BASE)) return;
  const caminho = url.origin + url.pathname, chave = caminho === BASE + "index.html" ? BASE : caminho;
  if (e.request.mode !== "navigate") { e.respondWith(arquivo(e, chave)); return; }
  if (chave !== BASE) return;
  const nova = renovar().then(limpar).catch(() => { /* sem rede ou publicação pela metade: fica o conjunto atual */ });
  e.waitUntil(nova);
  e.respondWith(pagina(e, nova));
});

/** Abre a página na versão publicada. Sem rede, ou com rede lenta, abre no último conjunto completo. */
async function pagina(e, nova) {
  await Promise.race([nova, new Promise((ok) => setTimeout(ok, ESPERA))]);
  const { atual } = await indice(), r = await buscar(atual, BASE);
  if (!r) return fetch(e.request);
  paginas.set(e.resultingClientId, atual);
  if (paginas.size > 20) paginas.delete(paginas.keys().next().value);
  return r;
}
async function arquivo(e, chave) {
  return await buscar(paginas.get(e.clientId) ?? (await indice()).atual, chave) ?? fetch(e.request);
}

/** Baixa o site inteiro. Só troca de conjunto se tudo chegou e algo mudou. */
function renovar() { return renovando ??= baixar().finally(() => { renovando = null; }); }
async function baixar() {
  const signal = AbortSignal.timeout(LIMITE);
  const pegar = async (a) => { const r = await fetch(new URL(a, BASE).href, { cache: "no-cache", signal }); if (!r.ok) throw new Error(`${a}: ${r.status}`); return r; };
  const lista = await (await pegar("arquivos.json")).json();
  const novos = await Promise.all(lista.map(async (a) => { const r = await pegar(a); return { chave: new URL(a, BASE).href, r, corpo: await r.clone().arrayBuffer() }; }));
  const { atual } = await indice();
  if (await mesmos(atual, novos)) return;
  const nome = `${PREFIXO}${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, c = await caches.open(nome);
  await Promise.all(novos.map(({ chave, r }) => c.put(chave, r)));
  // por último: se algo falhar antes daqui, o conjunto atual continua valendo
  await (await caches.open(INDICE)).put(CHAVE_INDICE, new Response(JSON.stringify({ atual: nome, anterior: atual })));
}
async function mesmos(nome, novos) {
  if (!nome || (await (await caches.open(nome)).keys()).length !== novos.length) return false;
  for (const { chave, corpo } of novos) {
    const r = await buscar(nome, chave); if (!r) return false;
    const a = new Uint8Array(await r.arrayBuffer()), b = new Uint8Array(corpo);
    if (a.length !== b.length || a.some((v, i) => v !== b[i])) return false;
  }
  return true;
}

async function indice() { return (await (await buscar(INDICE, CHAVE_INDICE))?.json()) ?? {}; }
async function buscar(nome, chave) { return nome && await caches.has(nome) ? (await caches.open(nome)).match(chave) : undefined; }
/** Guarda o conjunto atual e o anterior, que uma página aberta pode estar usando. */
async function limpar() {
  // em usuario.github.io, outros projetos dividem o mesmo espaço: só apaga o que é deste jogo
  const { atual, anterior } = await indice(), ficam = [INDICE, atual, anterior];
  await Promise.all((await caches.keys()).filter((k) => k.startsWith(PREFIXO) && !ficam.includes(k)).map((k) => caches.delete(k)));
}
