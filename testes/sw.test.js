import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const BASE = "https://exemplo.test/jogo/", CODIGO = readFileSync(new URL("../sw.js", import.meta.url), "utf8");

/** Roda o sw.js com um cache em memória e um site de mentira. */
function montar() {
  const guardado = new Map(), ouvintes = {}, site = { versao: "1", lista: ["./", "a.js", "b.js"], fora: false, falta: null, trava: null };
  const caches = {
    has: async (n) => guardado.has(n), keys: async () => [...guardado.keys()], delete: async (n) => guardado.delete(n),
    open: async (n) => {
      if (!guardado.has(n)) guardado.set(n, new Map()); const m = guardado.get(n);
      return { put: async (k, r) => { m.set(k, await r.arrayBuffer()); }, match: async (k) => (m.has(k) ? new Response(m.get(k)) : undefined), keys: async () => [...m.keys()] };
    },
  };
  const fetch = async (req) => {
    const nome = (req.url ?? req).slice(BASE.length) || "./", v = site.versao;
    if (site.fora) throw new TypeError("sem rede");
    if (site.trava) await site.trava;
    if (site.falta === nome) return new Response("", { status: 404 });
    return new Response(nome === "arquivos.json" ? JSON.stringify(site.lista) : `${nome} v${v}`);
  };
  const self = { registration: { scope: BASE }, addEventListener: (n, f) => { ouvintes[n] = f; } };
  vm.runInNewContext(CODIGO, { self, caches, fetch, URL, Response, AbortSignal, Uint8Array, setTimeout: (f) => setTimeout(f, 20) });
  const evento = async (n) => { let p; ouvintes[n]({ waitUntil: (x) => { p = x; } }); await p; };
  const pedir = async (arquivo, pagina, abrir = false) => {
    let r, fundo; const e = { request: { method: "GET", url: BASE + arquivo, mode: abrir ? "navigate" : "cors" }, clientId: abrir ? "" : pagina, resultingClientId: abrir ? pagina : "", respondWith: (x) => { r = x; }, waitUntil: (x) => { fundo = x; } };
    ouvintes.fetch(e); return { texto: await (await r).text(), fundo };
  };
  return { site, guardado, instalar: async () => { await evento("install"); await evento("activate"); }, abrir: (p) => pedir("", p, true), ler: async (a, p) => (await pedir(a, p)).texto };
}

test("com rede, abre a versão publicada; sem rede, abre a guardada inteira", async () => {
  const { site, instalar, abrir, ler } = montar(); await instalar();
  site.versao = "2"; assert.equal((await abrir("p1")).texto, "./ v2"); assert.equal(await ler("a.js", "p1"), "a.js v2");
  site.versao = "3"; site.fora = true; assert.equal((await abrir("p2")).texto, "./ v2"); assert.equal(await ler("b.js", "p2"), "b.js v2");
});

test("rede lenta não mistura versões: a página aberta fica no conjunto dela", async () => {
  const { site, instalar, abrir, ler } = montar(); await instalar();
  let soltar; site.versao = "2"; site.trava = new Promise((ok) => { soltar = ok; });
  const p = await abrir("p1"); assert.equal(p.texto, "./ v1"); assert.equal(await ler("a.js", "p1"), "a.js v1");
  soltar(); await p.fundo; // a versão nova termina de chegar com a página ainda carregando
  assert.equal(await ler("b.js", "p1"), "b.js v1");
  assert.equal((await abrir("p2")).texto, "./ v2"); assert.equal(await ler("b.js", "p2"), "b.js v2");
});

test("publicação pela metade é recusada", async () => {
  const { site, instalar, abrir, ler } = montar(); await instalar();
  site.versao = "2"; site.falta = "b.js";
  assert.equal((await abrir("p1")).texto, "./ v1"); assert.equal(await ler("a.js", "p1"), "a.js v1");
});

test("arquivo novo na lista entra no modo offline, e conjuntos velhos são apagados", async () => {
  const { site, guardado, instalar, abrir, ler } = montar(); guardado.set("quebra-cabeca-v1", new Map()); guardado.set("outro-projeto", new Map()); await instalar();
  assert.ok(!guardado.has("quebra-cabeca-v1"));
  await (await abrir("p0")).fundo; assert.equal(guardado.size, 3); // nada mudou: nenhum conjunto novo
  for (const v of ["2", "3", "4"]) { site.versao = v; site.lista = ["./", "a.js", "b.js", "c.js"]; await (await abrir("p" + v)).fundo; }
  assert.equal(guardado.size, 4); assert.ok(guardado.has("outro-projeto")); // índice, atual e anterior
  site.fora = true; await abrir("p5"); assert.equal(await ler("c.js", "p5"), "c.js v4");
});
