import test from "node:test";
import assert from "node:assert/strict";
import { cortar } from "../js/corte.js";
import { Jogo } from "../js/jogo.js";
import { Partida } from "../js/partida.js";

test("o clique pega a peça solta que aparece por cima de um bloco", () => {
  const j = new Jogo(cortar({ cols: 6, linhas: 4, larg: 1600, alt: 1000, semente: 7 }), { semente: 7, girar: false });
  const { cw, ch } = j.corte, por = (i, x, y) => { j.subir(j.pecas[i].g); Object.assign(j.pecas[i], { x, y }); };
  // só o que pegarEm usa, sem canvas; as peças contam como retângulos
  const partida = Object.assign(Object.create(Partida.prototype), {
    jogo: j, bandeja: null, area: { x: 0, y: 0, w: 0, h: 0 }, cam: { x: 0, y: 0, k: 1 },
    pecas: { contem: (i, x, y) => Math.abs(x) < cw / 2 && Math.abs(y) < ch / 2 },
  });
  por(0, 300, 300); por(1, ...j.lugarAoLado(0, 1)); assert.equal(j.encaixar(1), 1);
  assert.equal(partida.pegarEm(300, 300).i, 0);
  por(10, 300, 300); assert.equal(partida.pegarEm(300, 300).i, 10);
  por(2, ...j.lugarAoLado(1, 2)); assert.equal(j.encaixar(2), 1); // a união põe o bloco com z maior que o da peça solta
  assert.ok(j.pecas[0].z > j.pecas[10].z);
  assert.equal(partida.pegarEm(300, 300).i, 10);
});
