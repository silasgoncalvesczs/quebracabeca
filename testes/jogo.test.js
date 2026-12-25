import test from "node:test";
import assert from "node:assert/strict";
import { cortar, TAMANHOS } from "../js/corte.js";
import { Jogo } from "../js/jogo.js";
import { Robo } from "../js/robo.js";
import { criarRng, relogio } from "../js/util.js";

const novo = (t, girar = true, semente = 7, deitado = true) => new Jogo(cortar({ cols: deitado ? t.cols : t.linhas, linhas: deitado ? t.linhas : t.cols, larg: deitado ? 1600 : 1000, alt: deitado ? 1000 : 1600, semente }), { semente, girar });

test("bordas vizinhas são a mesma curva", () => {
  const c = cortar({ cols: 6, linhas: 4, larg: 1600, alt: 1000, semente: 3 });
  const abs = (p, l) => p.lados[l].map(([x, y]) => [x + p.casa[0], y + p.casa[1]]);
  for (const p of c.pecas) for (const [lado, oposto] of [[1, 3], [2, 0]]) {
    const v = p.vizinhas[lado]; if (v < 0) { assert.equal(p.lados[lado].length, 2); continue; }
    const a = abs(p, lado), b = abs(c.pecas[v], oposto).reverse();
    a.forEach((q, k) => { assert.ok(Math.hypot(q[0] - b[k][0], q[1] - b[k][1]) < 1e-6); });
  }
});

test("peças começam fora da área de montagem e sem se sobrepor", () => {
  for (const t of TAMANHOS) for (const deitado of [true, false]) {
    const j = novo(t, true, 5, deitado), min = Math.max(j.corte.cw, j.corte.ch);
    for (const p of j.pecas) {
      assert.ok(p.x < 0 || p.y < 0 || p.x > j.corte.larg || p.y > j.corte.alt);
      for (const q of j.pecas) if (q.i > p.i) assert.ok(Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) >= min, `${t.n}: ${p.i}/${q.i}`);
    }
  }
});

test("encaixa só vizinhas próximas e viradas igual", () => {
  const j = novo(TAMANHOS[0], false), [a, b] = j.pecas;
  const [x, y] = j.lugarAoLado(0, 1);
  b.x = x + 10; b.y = y - 10; b.r = 1; assert.equal(j.encaixar(1), 0);
  b.r = 0; b.x = x + j.corte.u; assert.equal(j.encaixar(1), 0);
  b.x = x + 10; assert.equal(j.encaixar(1), 1); assert.equal(a.g, b.g); assert.equal(j.unidas, 2);
  const [nx, ny] = j.lugarAoLado(0, 1); assert.ok(Math.hypot(b.x - nx, b.y - ny) < 1e-9);
});

test("girar um bloco mantém as peças encaixadas", () => {
  const j = novo(TAMANHOS[1]); for (let k = 0; k < 6; k++) j.aplicarDica(j.dica(criarRng(k)));
  const g = j.pecas.find((p) => j.grupo(p.g).length > 1);
  for (let k = 0; k < 5; k++) {
    j.girar(g.i, k % 2 ? 1 : -1);
    for (const p of j.grupo(g.g)) for (const v of j.corte.pecas[p.i].vizinhas) if (v >= 0 && j.pecas[v].g === p.g) { const [x, y] = j.lugarAoLado(p.i, v); assert.ok(Math.hypot(j.pecas[v].x - x, j.pecas[v].y - y) < 1e-6); }
  }
});

test("dicas resolvem todos os tamanhos, com e sem bandeja", () => {
  for (const t of TAMANHOS) for (const bandeja of [false, true]) {
    const j = novo(t), rng = criarRng(9); if (bandeja) { j.guardarNaBandeja(); assert.ok(j.pecas.every((p) => p.bandeja)); }
    let k = 0; while (!j.completo) { assert.ok(k++ <= t.n, "dicas demais"); j.aplicarDica(j.dica(rng)); }
    assert.equal(j.unidas, t.n); assert.equal(j.dica(rng), null);
  }
});

test("salvar e restaurar preserva o jogo e recusa dados ruins", () => {
  const a = novo(TAMANHOS[1]); for (let k = 0; k < 5; k++) a.aplicarDica(a.dica(criarRng(k)));
  const b = novo(TAMANHOS[1]); assert.ok(b.importar(JSON.parse(JSON.stringify(a.exportar())))); assert.deepEqual(b.exportar(), a.exportar());
  for (const ruim of [null, [], [[1]], a.exportar().map((p) => [NaN, 0, 0, 0, 0]), a.exportar().map((p) => [0, 0, 0, 999, 0])]) assert.equal(b.importar(ruim), false);
  assert.deepEqual(b.exportar(), a.exportar());
});

test("robô avança sem voltar e termina com todas as peças", () => {
  for (const nivel of ["calmo", "medio", "veloz"]) {
    const r = new Robo(54, nivel, 1); let antes = 0;
    for (let t = 0; t <= r.total + 1; t++) { const n = r.unidasEm(t); assert.ok(n >= antes); antes = n; }
    assert.equal(antes, 54);
  }
  assert.equal(new Robo(54, "sem", 1).ativo, false); assert.equal(new Robo(54, "sem", 1).unidasEm(999), 0);
});

test("conter mantém o bloco inteiro na área, em qualquer giro", () => {
  const j = novo(TAMANHOS[1]); for (let k = 0; k < 9; k++) j.aplicarDica(j.dica(criarRng(k)));
  const g = j.pecas.find((p) => j.grupo(p.g).length > 5), area = { x: -300, y: -500, w: 2200, h: 2000 };
  for (let k = 0; k < 4; k++) {
    j.girar(g.i); j.mover(g.g, 5000, -5000); j.conter(g.g, area);
    for (const p of j.grupo(g.g)) assert.ok(p.x > area.x && p.x < area.x + area.w && p.y > area.y && p.y < area.y + area.h);
  }
});

test("relógio", () => { assert.equal(relogio(65.9), "1:05"); assert.equal(relogio(3661), "1:01:01"); });
