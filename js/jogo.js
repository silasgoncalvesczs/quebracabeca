// Regras do jogo: onde cada peça está, o que está unido e o que encaixa. Não depende do navegador.
import { criarRng, embaralhar, girarVetor, limitar } from "./util.js";

export class Jogo {
  constructor(corte, { semente, girar = true }) {
    this.corte = corte;
    this.girarLigado = girar;
    const rng = criarRng(semente ^ 0x5bd1e995);
    const { mesa, vagas } = espalhar(corte, rng);
    this.mesa = mesa; // limites da mesa, em coordenadas da imagem
    this.topo = corte.n;
    this.ordem = embaralhar(corte.pecas.map((p) => p.i), rng); // ordem na bandeja
    this.pecas = corte.pecas.map((p) => ({
      i: p.i, x: vagas[p.i][0], y: vagas[p.i][1], inicio: vagas[p.i],
      r: girar ? Math.floor(rng() * 4) : 0, g: p.i, z: p.i, bandeja: false,
    }));
  }

  grupo(g) { return this.pecas.filter((p) => p.g === g); }

  /** Peças que já estão unidas a pelo menos uma outra. */
  get unidas() {
    const conta = new Map();
    for (const p of this.pecas) conta.set(p.g, (conta.get(p.g) ?? 0) + 1);
    let n = 0;
    for (const v of conta.values()) if (v > 1) n += v;
    // Com tudo unido em pares, mas em blocos separados, ainda não acabou.
    return n === this.corte.n && conta.size > 1 ? n - 1 : n;
  }

  get completo() { return this.pecas.every((p) => p.g === this.pecas[0].g); }

  /** Onde a peça b deve ficar para encaixar na peça a, do jeito que a está agora. */
  lugarAoLado(a, b) {
    const A = this.corte.pecas[a].casa, B = this.corte.pecas[b].casa, p = this.pecas[a];
    const [dx, dy] = girarVetor(B[0] - A[0], B[1] - A[1], p.r);
    return [p.x + dx, p.y + dy];
  }

  subir(g) { this.topo++; for (const p of this.grupo(g)) p.z = this.topo; }

  mover(g, dx, dy) { for (const p of this.grupo(g)) { p.x += dx; p.y += dy; } }

  /** Gira o grupo da peça i em torno dela. */
  girar(i, quartos = 1) {
    const eixo = this.pecas[i], { x, y } = eixo;
    for (const p of eixo.bandeja ? [eixo] : this.grupo(eixo.g)) {
      const [dx, dy] = girarVetor(p.x - x, p.y - y, quartos);
      p.x = x + dx; p.y = y + dy; p.r = (((p.r + quartos) % 4) + 4) % 4;
    }
  }

  /** Mantém um grupo inteiro dentro da área dada. Se ele não couber, fica no centro. */
  conter(g, area = this.mesa) {
    const L = this.grupo(g), { cw, ch } = this.corte, deitada = L[0].r % 2, w = (deitada ? ch : cw) / 2, h = (deitada ? cw : ch) / 2;
    const ajuste = (vs, meia, ini, tam) => {
      const a = Math.min(...vs) - meia, b = Math.max(...vs) + meia;
      return b - a > tam ? ini + tam / 2 - (a + b) / 2 : limitar(a, ini, ini + tam - (b - a)) - a;
    };
    this.mover(g, ajuste(L.map((p) => p.x), w, area.x, area.w), ajuste(L.map((p) => p.y), h, area.y, area.h));
  }

  /** Une o grupo a cada vizinha próxima e na mesma posição. O grupo menor é que se move. */
  encaixar(g, tolerancia = this.corte.u * 0.24) {
    let uniu = 0, tol = tolerancia;
    for (;;) {
      let melhor = null;
      for (const p of this.grupo(g)) {
        if (p.bandeja) continue;
        for (const v of this.corte.pecas[p.i].vizinhas) {
          if (v < 0) continue;
          const q = this.pecas[v];
          if (q.g === g || q.bandeja || q.r !== p.r) continue;
          const [x, y] = this.lugarAoLado(p.i, v), d = Math.hypot(q.x - x, q.y - y);
          if (d <= tol && (!melhor || d < melhor.d)) melhor = { d, q, dx: q.x - x, dy: q.y - y };
        }
      }
      if (!melhor) return uniu;
      const { q, dx, dy } = melhor, outro = q.g;
      if (this.grupo(g).length <= this.grupo(outro).length) this.mover(g, dx, dy);
      else this.mover(outro, -dx, -dy);
      for (const p of this.grupo(g)) p.g = outro;
      g = outro;
      this.subir(g);
      uniu++;
      tol = tolerancia * 0.6;
    }
  }

  /** Escolhe um movimento certo: a peça i, com seu grupo, vai para (x, y) virada em r. */
  dica(rng = Math.random) {
    if (this.completo) return null;
    const tam = new Map();
    for (const p of this.pecas) if (!p.bandeja) tam.set(p.g, (tam.get(p.g) ?? 0) + 1);
    let maior = -1;
    for (const [g, n] of tam) if (n > 1 && (maior < 0 || n > tam.get(maior))) maior = g;
    if (maior < 0) { // nada unido: usa como base uma peça da mesa ou, se não houver, põe um canto no lugar
      const naMesa = this.pecas.filter((p) => !p.bandeja);
      if (!naMesa.length) return { i: 0, x: this.corte.pecas[0].casa[0], y: this.corte.pecas[0].casa[1], r: 0 };
      maior = naMesa[Math.floor(rng() * naMesa.length)].g;
    }
    let melhor = null;
    for (const p of this.grupo(maior)) {
      for (const v of this.corte.pecas[p.i].vizinhas) {
        if (v < 0 || this.pecas[v].g === maior) continue;
        const q = this.pecas[v];
        const contato = this.corte.pecas[v].vizinhas.filter((w) => w >= 0 && this.pecas[w].g === maior).length;
        const nota = (q.bandeja ? 1 : tam.get(q.g)) * 10 - contato + rng() * 0.5;
        if (!melhor || nota < melhor.nota) melhor = { nota, a: p.i, b: v };
      }
    }
    const [x, y] = this.lugarAoLado(melhor.a, melhor.b);
    return { i: melhor.b, x, y, r: this.pecas[melhor.a].r };
  }

  aplicarDica({ i, x, y, r }) {
    const p = this.pecas[i];
    p.bandeja = false;
    this.girar(i, r - p.r);
    this.mover(p.g, x - p.x, y - p.y);
    this.subir(p.g);
    return this.encaixar(p.g, this.corte.u * 0.05);
  }

  /** Tela pequena: as peças soltas fora da área de montagem vão para a bandeja. */
  guardarNaBandeja() {
    const { larg, alt } = this.corte;
    for (const p of this.pecas) {
      const fora = p.x < 0 || p.y < 0 || p.x > larg || p.y > alt;
      if (fora && this.grupo(p.g).length === 1) p.bandeja = true;
    }
  }

  /** Tela grande: o que está na bandeja volta para o lugar inicial na mesa. */
  devolverAMesa() {
    for (const p of this.pecas) if (p.bandeja) { p.bandeja = false; [p.x, p.y] = p.inicio; }
  }

  /** Quadro pronto: deixa tudo em pé e no centro. */
  endireitar() {
    for (const p of this.pecas) { [p.x, p.y] = this.corte.pecas[p.i].casa; p.r = 0; p.bandeja = false; }
  }

  exportar() {
    return this.pecas.map((p) => [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, p.r, p.g, p.bandeja ? 1 : 0]);
  }

  /** Restaura um jogo salvo. Dados estranhos são recusados, e o jogo começa do zero. */
  importar(dados) {
    const n = this.corte.n, indice = (v) => Number.isInteger(v) && v >= 0 && v < n;
    const bom = Array.isArray(dados) && dados.length === n && dados.every((d) => Array.isArray(d)
      && Number.isFinite(d[0]) && Number.isFinite(d[1]) && [0, 1, 2, 3].includes(d[2]) && indice(d[3]));
    if (!bom) return false;
    dados.forEach(([x, y, r, g, b], i) => Object.assign(this.pecas[i], { x, y, r, g, bandeja: !!b }));
    return true;
  }
}

/** Distribui as peças em volta da área de montagem, sem sobrepor. */
function espalhar({ larg, alt, cw, ch, n }, rng) {
  const passo = Math.max(cw, ch) * 1.32;
  for (let f = 1.5; ; f += 0.05) {
    const W = larg * f, H = alt * f, x0 = (larg - W) / 2, y0 = (alt - H) / 2;
    const nx = Math.floor(W / passo), ny = Math.floor(H / passo), sx = W / nx, sy = H / ny, vagas = [];
    for (let l = 0; l < ny; l++) {
      for (let c = 0; c < nx; c++) {
        const x = x0 + (c + 0.5) * sx, y = y0 + (l + 0.5) * sy, m = 0.5;
        if (x > -cw * m && x < larg + cw * m && y > -ch * m && y < alt + ch * m) continue;
        vagas.push([x + (rng() - 0.5) * (sx - passo) * 0.8, y + (rng() - 0.5) * (sy - passo) * 0.8]);
      }
    }
    if (vagas.length >= n) return { mesa: { x: x0, y: y0, w: W, h: H }, vagas: embaralhar(vagas, rng) };
  }
}
