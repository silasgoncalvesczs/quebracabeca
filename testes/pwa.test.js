import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";

const raiz = new URL("../", import.meta.url), texto = (f) => readFileSync(new URL(f, raiz), "utf8");

test("o modo offline guarda todos os arquivos do site, e só os que existem", () => {
  const lista = [...texto("sw.js").match(/ARQUIVOS = \[([\s\S]*?)\]/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]).sort();
  const pasta = (p) => readdirSync(new URL(p, raiz)).map((f) => p + f);
  assert.deepEqual(lista, ["./", "icone.svg", "manifest.webmanifest", ...pasta("css/"), ...pasta("icones/"), ...pasta("js/")].sort());
});

test("os endereços são relativos, para funcionar em usuario.github.io/repositorio/", () => {
  const m = JSON.parse(texto("manifest.webmanifest"));
  assert.equal(m.start_url, "./"); assert.equal(m.scope, "./");
  const usados = [...m.icons.map((i) => i.src), ...[...texto("index.html").matchAll(/(?:src|href)="([^"#]+)"/g)].map((x) => x[1])];
  for (const u of usados) { assert.doesNotMatch(u, /^(\/|https?:)/); assert.ok(existsSync(new URL(u, raiz)), u); }
});
