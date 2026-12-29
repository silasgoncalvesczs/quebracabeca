// Uma partida em andamento: câmera, bandeja, animação, relógio e desenho da mesa.
import { limitar, misturar } from "./util.js";
import { Pecas } from "./desenho.js";

export class Partida {
  /** avisar(evento) recebe: "inicio", "mudou", "uniu", "fim". medidas() devolve { esq, dir, topo, base } em pixels. */
  constructor({ canvas, jogo, imagem, avisar, medidas }) {
    Object.assign(this, { canvas, jogo, avisar, medidas });
    this.g = canvas.getContext("2d");
    this.pecas = new Pecas(jogo.corte, imagem);
    this.tempo = 0; this.dicas = 0;
    this.iniciada = false; this.pausada = false; this.acabou = false;
    this.preso = null; // o que está na mão: { i, g, dx, dy }
    this.selecao = -1; this.rolagem = 0; this.zoomManual = false; this.modo = null;
    this.dicaEmCurso = null; this.sujo = true; this.brilho = new Map();
    this.vis = jogo.pecas.map((p) => ({ x: p.x, y: p.y, a: p.r * Math.PI / 2 })); // posição mostrada, que persegue a real
    this.calmo = matchMedia("(prefers-reduced-motion: reduce)");
    this.lerCores(); this.arrumar();
  }

  /** As cores da mesa vêm do tema, em css/estilo.css. */
  lerCores() {
    const e = getComputedStyle(document.documentElement), cor = (n) => e.getPropertyValue(n).trim();
    this.cores = { mesa: cor("--mesa"), borda: cor("--mesa-borda"), montagem: cor("--montagem"), fio: cor("--montagem-fio"), bandeja: cor("--bandeja"), rolagem: cor("--rolagem"), realce: cor("--realce") };
    this.sujo = true;
  }

  // ---- disposição da tela
  arrumar() {
    const W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    this.W = W; this.H = H; this.dpr = dpr;
    this.canvas.width = Math.round(W * dpr); this.canvas.height = Math.round(H * dpr);
    const pequena = W < 820 || H < 520 || W < H, modo = pequena ? "bandeja" : "mesa";
    if (modo !== this.modo && !this.acabou) {
      if (this.preso) this.soltar();
      if (modo === "bandeja") this.jogo.guardarNaBandeja(); else this.jogo.devolverAMesa();
      this.modo = modo; this.zoomManual = false;
    }
    const { esq, dir = 0, topo, base } = this.medidas(), tem = this.naBandeja().length > 0;
    this.bandeja = null;
    this.area = { x: esq, y: topo, w: W - esq - dir, h: H - topo - base };
    if (modo === "bandeja" && tem && !this.acabou) {
      if (W > H) {
        const w = limitar(W * 0.24, 150, 230);
        this.bandeja = { lado: true, x: W - dir - w, y: topo, w, h: H - topo - base, vaga: w / 2, faixas: 2 }; this.area.w -= w;
      } else {
        const h = limitar(H * 0.27, 130, 250);
        this.bandeja = { lado: false, x: esq, y: H - base - h, w: W - esq, h, vaga: h / 2, faixas: 2 }; this.area.h -= h;
      }
    }
    const { larg, alt } = this.jogo.corte, m = this.jogo.mesa;
    const cx = modo === "bandeja" || this.acabou ? { x: -larg * 0.04, y: -alt * 0.04, w: larg * 1.08, h: alt * 1.08 } : m;
    const a = this.area, k = Math.min((a.w - 12) / cx.w, (a.h - 12) / cx.h);
    this.base = { x: cx.x + cx.w / 2, y: cx.y + cx.h / 2, k };
    if (!this.zoomManual || !this.cam) this.cam = { ...this.base };
    this.rolagem = limitar(this.rolagem, 0, this.rolagemMax());
    if (!this.acabou) for (const g of new Set(this.jogo.pecas.filter((p) => !p.bandeja).map((p) => p.g))) this.conter(g);
    this.sujo = true;
  }

  /** Nada pode ficar fora do que se vê com o zoom em "Ver tudo". */
  conter(g) {
    const { x, y, k } = this.base, folga = this.jogo.corte.u * 0.5; // espaço para os encaixes, que saem do corpo da peça
    const w = this.area.w / k - folga, h = this.area.h / k - folga;
    this.jogo.conter(g, { x: x - w / 2, y: y - h / 2, w, h });
  }

  naBandeja() { return this.jogo.ordem.map((i) => this.jogo.pecas[i]).filter((p) => p.bandeja); }
  rolagemMax() {
    const b = this.bandeja; if (!b) return 0;
    return Math.max(0, Math.ceil(this.naBandeja().length / b.faixas) * b.vaga - (b.lado ? b.h : b.w));
  }
  rolar(d) { this.rolagem = limitar(this.rolagem + d, 0, this.rolagemMax()); this.sujo = true; }
  get escalaBandeja() { return this.bandeja.vaga * 0.94 / Math.max(this.pecas.w, this.pecas.h); }
  sobreBandeja(x, y) { const b = this.bandeja; return !!b && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h; }
  vagaDe(k) {
    const b = this.bandeja, ao = (Math.floor(k / b.faixas) + 0.5) * b.vaga - this.rolagem, tr = ((k % b.faixas) + 0.5) * b.vaga;
    return b.lado ? [b.x + tr, b.y + ao] : [b.x + ao, b.y + tr];
  }

  // ---- câmera
  get centro() { const a = this.area; return [a.x + a.w / 2, a.y + a.h / 2]; }
  paraTela(x, y) { const [cx, cy] = this.centro, c = this.cam; return [(x - c.x) * c.k + cx, (y - c.y) * c.k + cy]; }
  paraMesa(x, y) { const [cx, cy] = this.centro, c = this.cam; return [(x - cx) / c.k + c.x, (y - cy) / c.k + c.y]; }
  zoom(f, x, y) {
    const [mx, my] = this.paraMesa(x, y), [cx, cy] = this.centro, k = limitar(this.cam.k * f, this.base.k, this.base.k * 6);
    this.cam = { k, x: mx - (x - cx) / k, y: my - (y - cy) / k };
    this.zoomManual = k > this.base.k * 1.01; if (!this.zoomManual) this.cam = { ...this.base };
    this.limitarCamera();
  }
  deslizar(dx, dy) { this.cam.x -= dx / this.cam.k; this.cam.y -= dy / this.cam.k; this.zoomManual = true; this.limitarCamera(); }
  limitarCamera() { const m = this.jogo.mesa; this.cam.x = limitar(this.cam.x, m.x, m.x + m.w); this.cam.y = limitar(this.cam.y, m.y, m.y + m.h); this.sujo = true; }
  verTudo() { this.zoomManual = false; this.cam = { ...this.base }; this.sujo = true; }

  // ---- ações
  get livre() { return !this.pausada && !this.acabou && !this.dicaEmCurso; }
  comecar() { if (!this.iniciada) { this.iniciada = true; this.avisar("inicio"); } }

  /** Blocos da mesa, de baixo para cima. O desenho e o clique usam a mesma ordem. */
  empilhados() {
    const grupos = new Map();
    for (const p of this.jogo.pecas) if (!p.bandeja) { if (!grupos.has(p.g)) grupos.set(p.g, []); grupos.get(p.g).push(p); }
    // blocos grandes por baixo, para não esconder as peças soltas
    return [...grupos.values()].sort((a, b) => (b.length > 1) - (a.length > 1) || (a.length > 1 ? b.length - a.length : 0) || a[0].z - b[0].z);
  }

  pegarEm(x, y, folga = 0) {
    if (this.sobreBandeja(x, y)) {
      const k = this.naBandeja().findIndex((_, j) => { const [vx, vy] = this.vagaDe(j), m = this.bandeja.vaga / 2; return Math.abs(x - vx) < m && Math.abs(y - vy) < m; });
      return k < 0 ? null : this.naBandeja()[k];
    }
    const [mx, my] = this.paraMesa(x, y); let perto = null;
    for (const p of this.empilhados().flat().reverse()) {
      const a = -p.r * Math.PI / 2, dx = mx - p.x, dy = my - p.y;
      if (this.pecas.contem(p.i, dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a))) return p;
      const d = Math.hypot(dx, dy) * this.cam.k, max = this.jogo.corte.u * this.cam.k * 0.5 + folga;
      if (folga && d < max && (!perto || d < perto.d)) perto = { d, p };
    }
    return perto?.p ?? null;
  }

  pegar(p, x, y, elevar = 0) {
    this.comecar(); this.selecao = -1;
    const [mx, my] = this.paraMesa(x, y - elevar), daBandeja = p.bandeja;
    if (daBandeja) { p.bandeja = false; p.x = mx; p.y = my; }
    this.jogo.subir(p.g);
    this.preso = { i: p.i, g: p.g, dx: p.x - mx, dy: p.y - my, elevar: daBandeja ? elevar : 0, x, y };
    if (daBandeja) this.rolagem = limitar(this.rolagem, 0, this.rolagemMax());
    this.assentar(this.jogo.grupo(p.g)); this.sujo = true;
  }
  arrastar(x, y) {
    const h = this.preso; if (!h) return;
    h.x = x; h.y = y;
    const p = this.jogo.pecas[h.i], [mx, my] = this.paraMesa(x, y - h.elevar), dx = mx + h.dx - p.x, dy = my + h.dy - p.y;
    this.jogo.mover(h.g, dx, dy);
    for (const q of this.jogo.grupo(h.g)) { this.vis[q.i].x += dx; this.vis[q.i].y += dy; }
    this.sujo = true;
  }
  /** Solta o que está na mão. Devolve true se algo encaixou. */
  soltar() {
    const h = this.preso; if (!h) return false;
    this.preso = null; const L = this.jogo.grupo(h.g);
    if (L.length === 1 && this.sobreBandeja(h.x, h.y)) { L[0].bandeja = true; this.mudou(); return false; }
    this.conter(h.g);
    return this.tentarUnir(h.g);
  }
  tentarUnir(g) {
    const u = this.jogo.corte.u, tol = Math.max(u * 0.22, Math.min(12 / this.cam.k, u * 0.4));
    const antes = new Set(this.jogo.grupo(g).map((p) => p.i)), n = this.jogo.encaixar(g, tol);
    if (n) this.festejar([...antes][0]);
    this.mudou(); return n > 0;
  }
  festejar(i) {
    for (const p of this.jogo.grupo(this.jogo.pecas[i].g)) this.brilho.set(p.i, 1);
    this.avisar("uniu");
    if (this.jogo.completo) this.concluir(); else this.conter(this.jogo.pecas[i].g);
  }
  girar(i, quartos = 1) {
    if (!this.jogo.girarLigado) return false;
    this.comecar(); this.jogo.girar(i, quartos);
    const p = this.jogo.pecas[i];
    if (this.preso) { this.sujo = true; return true; }
    if (!p.bandeja) { this.jogo.subir(p.g); this.conter(p.g); this.tentarUnir(p.g); } else this.mudou();
    return true;
  }
  mudou() {
    this.sujo = true;
    if (this.bandeja && !this.naBandeja().length) this.arrumar(); // bandeja vazia: a mesa ocupa o espaço
    else this.rolagem = limitar(this.rolagem, 0, this.rolagemMax());
    this.avisar("mudou");
  }
  pedirDica() {
    if (!this.livre || this.preso) return false;
    const d = this.jogo.dica(); if (!d) return false;
    this.comecar(); this.dicas++; this.selecao = -1; this.verTudo();
    const p = this.jogo.pecas[d.i];
    if (p.bandeja) {
      const k = this.naBandeja().indexOf(p), [sx, sy] = this.vagaDe(k), [mx, my] = this.paraMesa(sx, sy);
      p.bandeja = false; p.x = mx; p.y = my; this.assentar([p]);
    }
    this.jogo.subir(p.g);
    this.dicaEmCurso = { ...d, t: 0, de: this.jogo.grupo(p.g).map((q) => ({ i: q.i, ...this.vis[q.i] })) };
    this.sujo = true; return true;
  }
  concluir() {
    this.acabou = true; this.preso = null; this.selecao = -1; this.zoomManual = false;
    this.jogo.endireitar(); this.arrumar(); this.avisar("fim");
  }

  // ---- animação
  assentar(lista) { for (const p of lista) this.vis[p.i] = { x: p.x, y: p.y, a: p.r * Math.PI / 2 }; }

  quadro(dt) {
    if (this.iniciada && this.livre) this.tempo += dt;
    dt = Math.min(dt, 0.05);
    const d = this.dicaEmCurso;
    if (d) {
      d.t += this.calmo.matches ? 1 : dt / 0.8; this.sujo = true;
      if (d.t >= 1) { this.dicaEmCurso = null; this.jogo.aplicarDica(d); this.assentar(this.jogo.grupo(this.jogo.pecas[d.i].g)); this.festejarDica(d.i); }
      else {
        const e = d.t < 0.5 ? 2 * d.t * d.t : 1 - (2 - 2 * d.t) ** 2 / 2, lider = d.de.find((q) => q.i === d.i);
        const giro = menorGiro(d.r * Math.PI / 2 - lider.a) * e, c = Math.cos(giro), s = Math.sin(giro);
        const lx = misturar(lider.x, d.x, e), ly = misturar(lider.y, d.y, e);
        for (const q of d.de) { const ox = q.x - lider.x, oy = q.y - lider.y; this.vis[q.i] = { x: lx + ox * c - oy * s, y: ly + ox * s + oy * c, a: q.a + giro }; }
      }
    } else {
      const f = this.calmo.matches ? 1 : 1 - Math.exp(-dt * 20);
      for (const p of this.jogo.pecas) {
        const v = this.vis[p.i], ex = p.x - v.x, ey = p.y - v.y, ea = menorGiro(p.r * Math.PI / 2 - v.a);
        if (Math.abs(ex) + Math.abs(ey) > 0.05 || Math.abs(ea) > 0.002) { v.x += ex * f; v.y += ey * f; v.a += ea * f; this.sujo = true; }
        else if (ex || ey || ea) { v.x = p.x; v.y = p.y; v.a = p.r * Math.PI / 2; this.sujo = true; }
      }
    }
    for (const [i, b] of this.brilho) { this.sujo = true; if (b - dt * 2.5 <= 0) this.brilho.delete(i); else this.brilho.set(i, b - dt * 2.5); }
    if (this.sujo) { this.sujo = false; this.desenhar(); }
  }
  festejarDica(i) { if (this.jogo.grupo(this.jogo.pecas[i].g).length > 1) this.festejar(i); this.mudou(); }

  desenhar() {
    const { g, W, H, cam, jogo } = this, { larg, alt } = jogo.corte;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const fundo = g.createRadialGradient(...this.centro, 0, ...this.centro, Math.max(W, H) * 0.7);
    fundo.addColorStop(0, this.cores.mesa); fundo.addColorStop(1, this.cores.borda); g.fillStyle = fundo; g.fillRect(0, 0, W, H);
    if (!this.acabou) {
      const [x, y] = this.paraTela(0, 0);
      g.fillStyle = this.cores.montagem; g.strokeStyle = this.cores.fio; g.lineWidth = 1.5; g.setLineDash([8, 7]);
      g.beginPath(); g.roundRect(x, y, larg * cam.k, alt * cam.k, 6); g.fill(); g.stroke(); g.setLineDash([]);
    }
    const ordem = this.empilhados(), naMao = this.preso?.g ?? (this.dicaEmCurso ? jogo.pecas[this.dicaEmCurso.i].g : -1);
    const tela = (p) => { const v = this.vis[p.i], [x, y] = this.paraTela(v.x, v.y); return { i: p.i, x, y, a: v.a }; };
    const sel = this.selecao >= 0 ? jogo.pecas[this.selecao] : null;
    for (const L of ordem) if (L[0].g !== naMao) this.pecas.desenhar(g, L.map(tela), cam.k, { destaque: sel && !sel.bandeja && sel.g === L[0].g ? this.cores.realce : null });
    for (const [i, b] of this.brilho) {
      const p = jogo.pecas[i]; if (p.bandeja) continue; const t = tela(p);
      g.save(); g.globalAlpha = b * 0.35; g.translate(t.x, t.y); g.rotate(t.a); g.scale(cam.k, cam.k); g.fillStyle = "#fff3cf"; g.fill(this.pecas.itens[i].caminho); g.restore();
    }
    if (this.bandeja) this.desenharBandeja(sel);
    const mao = ordem.find((L) => L[0].g === naMao);
    if (mao) this.pecas.desenhar(g, mao.map(tela), cam.k * 1.02, { alta: true });
  }

  desenharBandeja(sel) {
    const { g, bandeja: b } = this, k = this.escalaBandeja;
    g.fillStyle = this.cores.bandeja; g.fillRect(b.x, b.y, this.W - b.x, b.h); // o fundo vai até a borda, mesmo com recorte na tela
    g.save(); g.beginPath(); g.rect(b.x, b.y, b.w, b.h); g.clip();
    this.naBandeja().forEach((p, j) => {
      const [x, y] = this.vagaDe(j); if (x < b.x - b.vaga || x > b.x + b.w + b.vaga || y < b.y - b.vaga || y > b.y + b.h + b.vaga) return;
      this.pecas.desenhar(g, [{ i: p.i, x, y, a: this.vis[p.i].a }], k, { destaque: sel === p ? this.cores.realce : null });
    });
    const max = this.rolagemMax(); // indicador de que há mais peças
    if (max > 0) {
      const comp = b.lado ? b.h : b.w, t = comp * comp / (comp + max), o = (comp - t) * (this.rolagem / max);
      g.fillStyle = this.cores.rolagem; g.beginPath();
      if (b.lado) g.roundRect(b.x + 2, b.y + o, 4, t, 2); else g.roundRect(b.x + o, b.y + 2, t, 4, 2);
      g.fill();
    }
    g.restore();
  }

  /** Teclado: traz para a vista a peça escolhida na bandeja. */
  mostrarNaBandeja(p) {
    const b = this.bandeja, k = this.naBandeja().indexOf(p); if (!b || k < 0) return;
    this.rolagem = limitar((Math.floor(k / b.faixas) + 0.5) * b.vaga - (b.lado ? b.h : b.w) / 2, 0, this.rolagemMax());
  }
}

const menorGiro = (a) => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };
