// Corta um retângulo em peças de encaixe. Só geometria: não depende do navegador.
import { criarRng, misturar } from "./util.js";

export const TAMANHOS = [
  { n: 12, cols: 4, linhas: 3 },
  { n: 24, cols: 6, linhas: 4 },
  { n: 54, cols: 9, linhas: 6 },
  { n: 96, cols: 12, linhas: 8 },
];

/** Quanto o pino pode sair do corpo da peça, como fração do lado menor. */
export const SOBRA = 0.36;

/** Borda interna de A até B: 10 pontos, ou seja, 3 curvas de Bézier emendadas. */
function borda([ax, ay], [bx, by], u, rng) {
  const lado = rng() < 0.5 ? -1 : 1;
  const j = () => misturar(-0.035, 0.035, rng());
  const t = misturar(0.09, 0.108, rng());
  const a = j(), b = j(), c = j() * 0.6, d = j(), e = j();
  const perfil = [
    [0, 0], [0.2, a], [0.5 + b + d, -t + c], [0.5 - t + b, t + c],
    [0.5 - 2 * t + b - d, 3 * t + c], [0.5 + 2 * t + b - d, 3 * t + c],
    [0.5 + t + b, t + c], [0.5 + b + d, -t + c], [0.8, e], [1, 0],
  ];
  const len = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / len, dy = (by - ay) / len;
  return perfil.map(([s, p]) => {
    const q = p * u * lado;
    return [ax + dx * s * len - dy * q, ay + dy * s * len + dx * q];
  });
}

export function cortar({ cols, linhas, larg, alt, semente }) {
  const rng = criarRng(semente);
  const cw = larg / cols, ch = alt / linhas, u = Math.min(cw, ch);
  const ponto = (c, l) => [c * cw, l * ch];
  const vert = new Map(), horiz = new Map(); // vert: à direita de (c,l); horiz: embaixo de (c,l)
  for (let l = 0; l < linhas; l++) {
    for (let c = 0; c < cols; c++) {
      if (c < cols - 1) vert.set(`${c},${l}`, borda(ponto(c + 1, l), ponto(c + 1, l + 1), u, rng));
      if (l < linhas - 1) horiz.set(`${c},${l}`, borda(ponto(c, l + 1), ponto(c + 1, l + 1), u, rng));
    }
  }
  const inv = (b) => b && [...b].reverse();
  const pecas = [];
  for (let l = 0; l < linhas; l++) {
    for (let c = 0; c < cols; c++) {
      const casa = [(c + 0.5) * cw, (l + 0.5) * ch];
      const lados = [ // sentido horário a partir do canto superior esquerdo
        horiz.get(`${c},${l - 1}`) ?? [ponto(c, l), ponto(c + 1, l)],
        vert.get(`${c},${l}`) ?? [ponto(c + 1, l), ponto(c + 1, l + 1)],
        inv(horiz.get(`${c},${l}`)) ?? [ponto(c + 1, l + 1), ponto(c, l + 1)],
        inv(vert.get(`${c - 1},${l}`)) ?? [ponto(c, l + 1), ponto(c, l)],
      ].map((b) => b.map(([x, y]) => [x - casa[0], y - casa[1]]));
      const i = l * cols + c;
      pecas.push({
        i, c, l, casa, lados,
        vizinhas: [l > 0 ? i - cols : -1, c < cols - 1 ? i + 1 : -1, l < linhas - 1 ? i + cols : -1, c > 0 ? i - 1 : -1],
      });
    }
  }
  return { cols, linhas, larg, alt, cw, ch, u, n: pecas.length, pecas };
}
