// Transforma o corte e a imagem em peças prontas para desenhar (uma figura e uma sombra por peça).
import { SOBRA } from "./corte.js";

export function tracar(lados) {
  const p = new Path2D();
  p.moveTo(...lados[0][0]);
  for (const l of lados) {
    if (l.length === 2) p.lineTo(...l[1]);
    else for (let k = 1; k < 10; k += 3) p.bezierCurveTo(...l[k], ...l[k + 1], ...l[k + 2]);
  }
  p.closePath();
  return p;
}

export class Pecas {
  constructor(corte, imagem) {
    this.corte = corte;
    const esc = imagem.width / corte.larg, m = corte.u * SOBRA;
    this.w = corte.cw + 2 * m; this.h = corte.ch + 2 * m;
    const novo = (k) => { const c = document.createElement("canvas"); c.width = Math.ceil(this.w * k); c.height = Math.ceil(this.h * k); return c; };
    const teste = document.createElement("canvas").getContext("2d");
    this.teste = teste;
    this.itens = corte.pecas.map((p) => {
      const caminho = tracar(p.lados), fig = novo(esc), g = fig.getContext("2d");
      g.scale(esc, esc); g.translate(this.w / 2, this.h / 2);
      g.save(); g.clip(caminho);
      g.drawImage(imagem, -p.casa[0], -p.casa[1], corte.larg, corte.alt);
      const e = corte.u * 0.014; // relevo: luz de um lado, sombra do outro
      g.lineWidth = e * 2;
      g.translate(e, e); g.strokeStyle = "rgba(255,255,255,.3)"; g.stroke(caminho);
      g.translate(-2 * e, -2 * e); g.strokeStyle = "rgba(0,0,0,.3)"; g.stroke(caminho);
      g.restore();
      g.lineWidth = 1; g.strokeStyle = "rgba(0,0,0,.45)"; g.stroke(caminho);

      const ks = Math.min(esc, 80 / corte.u), sombra = novo(ks), s = sombra.getContext("2d");
      s.scale(ks, ks); s.translate(this.w / 2, this.h / 2);
      s.shadowColor = "rgba(0,0,0,.6)"; s.shadowBlur = corte.u * 0.07 * ks; s.fillStyle = "rgba(0,0,0,.35)"; s.fill(caminho);
      return { caminho, fig, sombra };
    });
  }

  contem(i, x, y) { return this.teste.isPointInPath(this.itens[i].caminho, x, y); }

  /** Desenha uma lista de peças {i, x, y, a} em pixels: primeiro as sombras, depois as figuras. */
  desenhar(g, lista, k, { alta = false, destaque = null } = {}) {
    const u = this.corte.u * k, desvio = alta ? u * 0.11 : u * 0.03;
    const por = (p, img, d) => {
      g.save(); g.translate(p.x + d * 0.6, p.y + d); g.rotate(p.a); g.scale(k, k);
      g.drawImage(img, -this.w / 2, -this.h / 2, this.w, this.h); g.restore();
    };
    for (const p of lista) por(p, this.itens[p.i].sombra, desvio);
    for (const p of lista) por(p, this.itens[p.i].fig, 0);
    if (destaque) for (const p of lista) {
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(k, k);
      g.lineWidth = 3 / k; g.strokeStyle = destaque; g.stroke(this.itens[p.i].caminho); g.restore();
    }
  }
}
