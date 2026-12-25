// As imagens do jogo, desenhadas em código. Todas usam o espaço 1600 × 1000.
import { criarRng, misturar } from "./util.js";

export const LARG = 1600, ALT = 1000;

const TAU = Math.PI * 2;

function degrade(g, x0, y0, x1, y1, cores) {
  const d = g.createLinearGradient(x0, y0, x1, y1);
  cores.forEach((c, i) => d.addColorStop(i / (cores.length - 1), c));
  return d;
}
function forma(g, cor, pontos) {
  g.fillStyle = cor; g.beginPath();
  pontos.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath(); g.fill();
}
function bola(g, cor, x, y, rx, ry = rx, giro = 0) {
  g.fillStyle = cor; g.beginPath(); g.ellipse(x, y, rx, ry, giro, 0, TAU); g.fill();
}
/** Morro em curva suave, do topo dado até a base. */
function morro(g, cor, x, base, meia, altura, ombro = 0.5) {
  g.fillStyle = cor; g.beginPath(); g.moveTo(x - meia, base);
  g.bezierCurveTo(x - meia * ombro, base, x - meia * 0.55, base - altura, x, base - altura);
  g.bezierCurveTo(x + meia * 0.55, base - altura, x + meia * ombro, base, x + meia, base);
  g.fill();
}
function folha(g, cor, x, y, comp, larg, giro, nervura = "rgba(255,255,255,.22)") {
  g.save(); g.translate(x, y); g.rotate(giro);
  g.fillStyle = cor; g.beginPath(); g.moveTo(0, 0);
  g.quadraticCurveTo(comp * 0.45, -larg, comp, 0); g.quadraticCurveTo(comp * 0.45, larg, 0, 0); g.fill();
  g.strokeStyle = nervura; g.lineWidth = Math.max(1.5, larg * 0.05); g.beginPath(); g.moveTo(0, 0); g.lineTo(comp * 0.95, 0);
  for (let k = 1; k < 6; k++) {
    const p = comp * k * 0.15, a = larg * 0.42 * Math.sin((k / 6.5) * Math.PI);
    g.moveTo(p, 0); g.lineTo(p + comp * 0.08, -a); g.moveTo(p, 0); g.lineTo(p + comp * 0.08, a);
  }
  g.stroke(); g.restore();
}
function palmeira(g, x, y, h, rng, tronco = "#5a3d2b", verde = ["#1f6b4a", "#2f8a5a"]) {
  const topo = [x + h * 0.12, y - h];
  g.strokeStyle = tronco; g.lineCap = "round"; g.lineWidth = h * 0.055; g.beginPath(); g.moveTo(x, y);
  g.quadraticCurveTo(x - h * 0.05, y - h * 0.6, ...topo); g.stroke();
  for (let k = 0; k < 9; k++) {
    const a = -Math.PI + (k / 8) * Math.PI + (rng() - 0.5) * 0.2, c = h * 0.42;
    const fx = topo[0] + Math.cos(a) * c, fy = topo[1] + Math.sin(a) * c * 0.55 + h * 0.13;
    g.strokeStyle = verde[k % 2]; g.lineWidth = h * 0.045; g.beginPath(); g.moveTo(...topo);
    g.quadraticCurveTo(topo[0] + Math.cos(a) * c * 0.6, topo[1] + Math.sin(a) * c * 0.75 - h * 0.05, fx, fy); g.stroke();
  }
}

function baia(g, rng) {
  g.fillStyle = degrade(g, 0, 0, 0, 640, ["#27346b", "#80508f", "#ec7f6a", "#ffd08a"]); g.fillRect(0, 0, LARG, 640);
  for (let k = 14; k > 0; k--) bola(g, `rgba(255,226,150,${0.05})`, 1060, 500, 70 + k * 26);
  bola(g, "#fff0b8", 1060, 500, 66);
  for (let k = 0; k < 26; k++) { // nuvens listradas
    const x = rng() * LARG, y = 40 + rng() * 380, w = 90 + rng() * 230;
    for (let j = 0; j < 4; j++) bola(g, `rgba(255,${190 + j * 14},${170 + j * 10},.2)`, x + j * 26 - 40, y + j * 7, w * (1 - j * 0.16), 9 + rng() * 7);
  }
  morro(g, "#8a5a8c", 200, 645, 420, 210); morro(g, "#7b5088", 1420, 645, 420, 260);
  morro(g, "#67467f", 820, 645, 300, 130); morro(g, "#54396f", 1290, 645, 260, 170);
  morro(g, "#3b2b57", 470, 650, 215, 390, 0.72); morro(g, "#46325f", 690, 650, 190, 190, 0.8);
  g.fillStyle = "rgba(255,170,130,.22)"; g.beginPath(); g.moveTo(478, 262); g.bezierCurveTo(585, 280, 590, 560, 640, 650); g.lineTo(560, 650); g.bezierCurveTo(530, 520, 545, 330, 478, 262); g.fill();
  g.strokeStyle = "#241a3a"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(470, 262); g.quadraticCurveTo(590, 400, 690, 460); g.stroke();
  g.fillStyle = "#ffd34d"; g.beginPath(); g.roundRect(562, 372, 44, 26, 8); g.fill(); g.fillStyle = "#33264f"; g.fillRect(569, 378, 30, 9);
  g.fillStyle = degrade(g, 0, 640, 0, ALT, ["#f49a78", "#96608f", "#2b4a7c", "#173a5e"]); g.fillRect(0, 640, LARG, 360);
  for (let k = 0; k < 420; k++) { // reflexos na água
    const y = 645 + rng() ** 1.4 * 350, perto = (y - 640) / 360, noSol = rng() < 0.4;
    const x = noSol ? 1060 + (rng() - 0.5) * (120 + perto * 330) : rng() * LARG;
    g.fillStyle = noSol ? `rgba(255,232,170,${0.55 - perto * 0.3})` : rng() < 0.5 ? "rgba(255,190,160,.2)" : "rgba(18,30,70,.25)";
    g.fillRect(x, y, 16 + perto * 70 * rng(), 2 + perto * 4);
  }
  for (let k = 0; k < 95; k++) { // luzes da cidade
    const x = rng() * LARG; g.fillStyle = ["#ffe9a8", "#ffc46b", "#fff"][k % 3]; g.fillRect(x, 628 + rng() * 14, 4, 5);
  }
  const barcos = [[260, 760, 1, "#e94f4f"], [620, 720, 0.7, "#2fa6a0"], [1330, 740, 0.85, "#f4b63f"], [890, 860, 1.35, "#3e7fd1"], [1500, 890, 1.2, "#d8568c"], [130, 900, 1.25, "#5cb85c"], [1130, 700, 0.5, "#fff"]];
  for (const [x, y, s, cor] of barcos) {
    g.save(); g.translate(x, y); g.scale(s, s);
    bola(g, "rgba(10,20,50,.35)", 0, 24, 88, 9);
    forma(g, cor, [[-76, 0], [80, 0], [58, 24], [-58, 24]]); g.fillStyle = "rgba(255,255,255,.75)"; g.fillRect(-73, 4, 148, 4);
    g.fillStyle = "#3a2a22"; g.fillRect(-3, -122, 5, 122);
    forma(g, "#fff6e4", [[6, -118], [70, -12], [6, -12]]); forma(g, cor, [[-7, -104], [-54, -12], [-7, -12]]);
    forma(g, "rgba(0,0,0,.1)", [[6, -60], [41, -60], [70, -12], [6, -12]]); g.restore();
  }
  forma(g, "#10283a", [[0, 1000], [0, 940], [180, 965], [360, 1000]]); forma(g, "#10283a", [[1600, 1000], [1600, 930], [1440, 968], [1250, 1000]]);
  palmeira(g, 60, 985, 420, rng, "#1b1526", ["#132f35", "#1d4543"]); palmeira(g, 1530, 990, 340, rng, "#1b1526", ["#132f35", "#1d4543"]);
  g.strokeStyle = "#2a2040"; g.lineWidth = 4;
  for (let k = 0; k < 13; k++) { const x = 720 + rng() * 780, y = 90 + rng() * 260, s = 10 + rng() * 12; g.beginPath(); g.moveTo(x - s, y - s * 0.4); g.quadraticCurveTo(x - s * 0.4, y - s * 0.6, x, y); g.quadraticCurveTo(x + s * 0.4, y - s * 0.6, x + s, y - s * 0.4); g.stroke(); }
}

function casinha(g, x, base, w, h, cor, borda, rng) {
  g.fillStyle = cor; g.fillRect(x, base - h, w, h);
  g.fillStyle = degrade(g, x, 0, x + w, 0, ["rgba(255,255,255,.12)", "rgba(0,0,0,.14)"]); g.fillRect(x, base - h, w, h);
  g.fillStyle = borda; g.fillRect(x, base - h, 8, h); g.fillRect(x + w - 8, base - h, 8, h); g.fillRect(x, base - 26, w, 26);
  forma(g, "#a9492f", [[x - 14, base - h], [x + 16, base - h - 62], [x + w - 16, base - h - 62], [x + w + 14, base - h]]);
  for (let k = 0; k < w / 16; k++) { g.fillStyle = k % 2 ? "#c65f3d" : "#8d3a27"; g.fillRect(x - 10 + k * 17, base - h - 9, 12, 12); }
  g.strokeStyle = "rgba(70,20,10,.4)"; g.lineWidth = 3; for (let k = 1; k < w / 24; k++) { g.beginPath(); g.moveTo(x + k * 24, base - h - 60); g.lineTo(x + k * 24, base - h - 8); g.stroke(); }
  const andares = h > 300 ? 2 : 1, vaos = Math.max(2, Math.round(w / 90)), passo = w / vaos;
  for (let a = 0; a < andares; a++) for (let v = 0; v < vaos; v++) {
    const cx = x + passo * (v + 0.5), y = base - h + 44 + a * (h / andares), porta = a === andares - 1 && v === Math.floor(vaos / 2);
    const vw = 46, vh = porta ? base - y - 4 : Math.min(104, h / andares - 95), folhaCor = ["#2c5f8a", "#2f7a54", "#8a2f3b", "#6a4a86"][Math.floor(rng() * 4)];
    g.fillStyle = borda; g.beginPath(); g.roundRect(cx - vw / 2 - 7, y - 7, vw + 14, vh + 12, [26, 26, 0, 0]); g.fill();
    g.fillStyle = porta ? folhaCor : rng() < 0.5 ? "#ffdf8c" : "#38506b"; g.beginPath(); g.roundRect(cx - vw / 2, y, vw, vh, [20, 20, 0, 0]); g.fill();
    g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(cx - 1.5, y, 3, vh); if (!porta) g.fillRect(cx - vw / 2, y + vh / 2, vw, 3);
    if (!porta) {
      g.fillStyle = folhaCor; g.fillRect(cx - vw / 2 - 19, y + 6, 14, vh - 6); g.fillRect(cx + vw / 2 + 5, y + 6, 14, vh - 6);
      g.fillStyle = "#6b4a33"; g.fillRect(cx - vw / 2 - 6, y + vh, vw + 12, 11);
      for (let k = 0; k < 8; k++) { bola(g, ["#3f8f4f", "#57a85c"][k % 2], cx - 25 + k * 7, y + vh - 3, 7); if (k % 2) bola(g, ["#ff6b8b", "#ffd34d", "#fff"][k % 3], cx - 25 + k * 7, y + vh - 9, 5); }
    }
  }
}

function casario(g, rng) {
  g.fillStyle = degrade(g, 0, 0, 0, 560, ["#2f8fd0", "#86c9ea", "#e2f3ee"]); g.fillRect(0, 0, LARG, 800);
  for (let k = 0; k < 9; k++) { const x = k * 195 + rng() * 90, y = 50 + rng() * 150; for (let j = 0; j < 8; j++) bola(g, `rgba(255,255,255,${0.55})`, x + (j - 4) * 22, y - Math.sin((j / 7) * Math.PI) * 22 + rng() * 8, 24 + rng() * 16); }
  morro(g, "#7fb58e", 240, 520, 480, 220); morro(g, "#69a57e", 1240, 520, 560, 270); morro(g, "#4d8f69", 760, 530, 430, 150);
  for (let k = 0; k < 120; k++) bola(g, ["rgba(30,90,60,.4)", "rgba(190,225,140,.35)"][k % 2], rng() * LARG, 410 + rng() * 120, 9 + rng() * 15);
  // igreja no alto
  g.fillStyle = "#fbf4e4"; g.fillRect(700, 230, 210, 260); g.fillRect(676, 170, 62, 320); g.fillRect(872, 170, 62, 320);
  g.fillStyle = "#e0b04a"; for (const x of [676, 872]) { g.fillRect(x - 5, 166, 72, 11); g.fillRect(x - 5, 262, 72, 7); g.fillRect(x, 170, 6, 320); g.fillRect(x + 56, 170, 6, 320); }
  for (const x of [707, 903]) { forma(g, "#a9492f", [[x - 36, 168], [x, 92], [x + 36, 168]]); g.fillStyle = "#6b4a1e"; g.fillRect(x - 2, 60, 4, 34); g.fillRect(x - 10, 69, 20, 4); g.fillStyle = "#3b5870"; g.beginPath(); g.roundRect(x - 13, 192, 26, 48, [13, 13, 0, 0]); g.fill(); bola(g, "#d9a437", x, 222, 9, 11); }
  g.fillStyle = "#fbf4e4"; g.beginPath(); g.moveTo(738, 232); g.quadraticCurveTo(770, 226, 805, 160); g.quadraticCurveTo(840, 226, 872, 232); g.fill();
  bola(g, "#e0b04a", 805, 270, 31); bola(g, "#39749c", 805, 270, 23); g.strokeStyle = "#fff"; g.lineWidth = 3; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; g.beginPath(); g.moveTo(805 - Math.cos(a) * 22, 270 - Math.sin(a) * 22); g.lineTo(805 + Math.cos(a) * 22, 270 + Math.sin(a) * 22); g.stroke(); }
  const cores = [["#f2c14e", "#fff4d8"], ["#d9604c", "#fbe7d0"], ["#4f9fc4", "#f4f7ee"], ["#e88fa2", "#fff1ea"], ["#6db28a", "#f7f4dd"], ["#9a7fc0", "#f6ecfa"], ["#ef9150", "#fff0d9"], ["#e9e2cd", "#3f77a0"]];
  let x = -30; const larguras = [250, 200, 270, 190, 260, 210, 250, 230];
  larguras.forEach((w, i) => { casinha(g, x, 740 + Math.abs(i - 3.5) * 7, w - 6, 235 + ((i * 97) % 130), ...cores[i], rng); x += w; });
  g.fillStyle = degrade(g, 0, 735, 0, ALT, ["#b9a58d", "#7d6c60"]); g.beginPath(); g.moveTo(0, 764); g.quadraticCurveTo(800, 726, 1600, 764); g.lineTo(1600, 1000); g.lineTo(0, 1000); g.fill();
  for (let l = 0; l < 13; l++) { // pedras do calçamento
    const y = 764 + l * l * 1.15 + l * 5, t = 15 + l * 2.6;
    for (let px = (l % 2) * -t; px < LARG + t; px += t * 2.25) { const v = 105 + rng() * 85; bola(g, `rgb(${v + 16},${v + 2},${v - 12})`, px + rng() * 8, y + rng() * 4, t, t * 0.42, (rng() - 0.5) * 0.2); bola(g, "rgba(255,255,255,.1)", px, y - t * 0.12, t * 0.6, t * 0.16); }
  }
  for (const px of [330, 1190]) { // lampiões
    g.fillStyle = "#26302f"; g.fillRect(px - 5, 540, 10, 340); g.fillRect(px - 18, 868, 36, 16); forma(g, "#26302f", [[px - 24, 494], [px, 466], [px + 24, 494]]);
    forma(g, "#ffe9a0", [[px - 20, 494], [px + 20, 494], [px + 12, 540], [px - 12, 540]]); g.strokeStyle = "#26302f"; g.lineWidth = 4; g.stroke();
  }
  // carrinho de frutas
  bola(g, "rgba(0,0,0,.25)", 810, 938, 170, 17); g.fillStyle = "#8a5531"; g.fillRect(670, 838, 280, 54); g.fillStyle = "#a86c40"; g.fillRect(670, 838, 280, 12);
  for (const rx of [725, 895]) { bola(g, "#3b2a20", rx, 902, 37); bola(g, "#c99b63", rx, 902, 27); g.strokeStyle = "#3b2a20"; g.lineWidth = 5; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; g.beginPath(); g.moveTo(rx - Math.cos(a) * 28, 902 - Math.sin(a) * 28); g.lineTo(rx + Math.cos(a) * 28, 902 + Math.sin(a) * 28); g.stroke(); } }
  for (let k = 0; k < 34; k++) bola(g, ["#ef8b2c", "#e5453d", "#f6cf3a", "#6fae3e"][Math.floor(k / 9) % 4], 688 + (k % 17) * 15.4, 830 - Math.floor(k / 17) * 14, 11);
  g.fillStyle = "#fff"; g.fillRect(684, 700, 6, 140); g.fillRect(930, 700, 6, 140);
  for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#fff6e6" : "#d6453f"; g.beginPath(); g.moveTo(660 + k * 37.5, 700); g.lineTo(682 + k * 32, 658); g.lineTo(714 + k * 32, 658); g.lineTo(697.5 + k * 37.5, 700); g.arc(678.7 + k * 37.5, 700, 18.7, 0, Math.PI); g.fill(); }
}

function festa(g, rng) {
  g.fillStyle = degrade(g, 0, 0, 0, 700, ["#0b1238", "#22286a", "#58398a", "#b2558a"]); g.fillRect(0, 0, LARG, 800);
  for (let k = 0; k < 260; k++) bola(g, `rgba(255,250,220,${0.3 + rng() * 0.7})`, rng() * LARG, rng() * 520, 1 + rng() * 2.6);
  bola(g, "rgba(255,240,190,.13)", 1330, 170, 130); bola(g, "#ffeebb", 1330, 170, 78); for (const [x, y, r] of [[1305, 150, 15], [1350, 190, 20], [1346, 135, 9]]) bola(g, "rgba(200,170,110,.35)", x, y, r);
  for (const [x, y, s, a, b] of [[210, 200, 1.1, "#e5484d", "#ffd34d"], [560, 130, 0.75, "#3aa6a0", "#fff1c9"], [900, 230, 0.9, "#f08a3c", "#5a3fa0"], [1120, 90, 0.55, "#e86aa0", "#ffe27a"]]) { // balões de papel
    g.save(); g.translate(x, y); g.scale(s, s); bola(g, "rgba(255,190,90,.16)", 0, 10, 120);
    forma(g, a, [[0, -90], [62, -10], [26, 70], [-26, 70], [-62, -10]]); forma(g, b, [[0, -90], [24, -10], [10, 70], [-10, 70], [-24, -10]]); forma(g, "rgba(255,255,255,.22)", [[0, -90], [-62, -10], [-24, -10]]);
    g.fillStyle = b; g.fillRect(-62, -14, 124, 9); bola(g, "#ffe88a", 0, 80, 10, 14); g.restore();
  }
  morro(g, "#241f55", 260, 730, 520, 210); morro(g, "#1d1947", 1250, 730, 600, 170);
  const cores = ["#e5484d", "#ffd34d", "#3aa6a0", "#f08a3c", "#4f7fe0", "#e86aa0", "#8bcf5a"];
  casinha(g, 40, 780, 260, 230, "#e7a640", "#fff0cf", rng); casinha(g, 1290, 785, 270, 245, "#4c9fb5", "#fff0cf", rng); casinha(g, 330, 755, 190, 190, "#cf5d62", "#ffe9d6", rng); casinha(g, 1080, 758, 190, 185, "#7fae58", "#fff4d6", rng);
  g.fillStyle = degrade(g, 0, 745, 0, ALT, ["#7a4a3c", "#4a2b33"]); g.beginPath(); g.moveTo(0, 775); g.quadraticCurveTo(800, 735, 1600, 775); g.lineTo(1600, 1000); g.lineTo(0, 1000); g.fill();
  for (let k = 0; k < 330; k++) bola(g, ["rgba(255,190,110,.22)", "rgba(30,10,30,.25)"][k % 2], rng() * LARG, 780 + rng() * 220, 4 + rng() * 15, 2 + rng() * 4);
  [[0, 300, 1600, 330, 95], [0, 420, 1600, 400, 120], [0, 60, 1600, 40, 85]].forEach(([x0, y0, x1, y1, q], f) => { // cordões de bandeirinhas
    const P = (t) => [misturar(x0, x1, t), misturar(y0, y1, t) + Math.sin(((t * 2) % 1) * Math.PI) * q];
    g.strokeStyle = "#f7e6c0"; g.lineWidth = 3; g.beginPath(); for (let k = 0; k <= 120; k++) g[k ? "lineTo" : "moveTo"](...P(k / 120)); g.stroke();
    for (let k = 0; k < 34; k++) { const [x, y] = P((k + 0.5) / 34); g.save(); g.translate(x, y); g.rotate((rng() - 0.5) * 0.25); const w = 15, h = 41; forma(g, cores[(k * 3 + f * 2) % 7], [[-w, 0], [w, 0], [w, h], [0, h - 13], [-w, h]]); forma(g, "rgba(255,255,255,.18)", [[-w, 0], [0, 0], [0, h - 13], [-w, h]]); g.restore(); }
  });
  for (let k = 11; k > 0; k--) bola(g, "rgba(255,150,50,.05)", 800, 800, k * 42, k * 32); // fogueira
  for (let k = 0; k < 5; k++) for (const d of [-1, 1]) { g.save(); g.translate(800, 905 - k * 25); g.rotate(d * 0.12); g.fillStyle = k % 2 ? "#6d4027" : "#8a5231"; g.beginPath(); g.roundRect(-104 + k * 9, -11, 208 - k * 18, 22, 9); g.fill(); bola(g, "#d6a26a", d * (100 - k * 9), 0, 9, 11); g.restore(); }
  for (const [cor, w, h] of [["#e2412f", 100, 260], ["#f5832f", 74, 210], ["#ffc53d", 48, 150], ["#fff3b0", 24, 90]]) { g.fillStyle = cor; g.beginPath(); g.moveTo(800 - w, 830); g.bezierCurveTo(800 - w * 1.25, 830 - h * 0.45, 800 - w * 0.2, 830 - h * 0.45, 800 - w * 0.1, 830 - h); g.bezierCurveTo(800 + w * 0.5, 830 - h * 0.65, 800 + w * 1.35, 830 - h * 0.4, 800 + w, 830); g.quadraticCurveTo(800, 872, 800 - w, 830); g.fill(); }
  for (let k = 0; k < 48; k++) bola(g, ["#ffd66b", "#ff8d3a"][k % 2], 800 + (rng() - 0.5) * 300, 780 - rng() * 330, 2 + rng() * 3.5);
  const pessoa = (x, y, s, roupa, pele, saia) => { // par de dançarinos
    g.save(); g.translate(x, y); g.scale(s, s); bola(g, "rgba(20,5,20,.4)", 0, 4, 48, 9); g.lineCap = "round";
    if (saia) { forma(g, roupa, [[-16, -100], [16, -100], [54, -28], [-54, -28]]); for (let k = 0; k < 7; k++) bola(g, k % 2 ? "#ffd34d" : "#fff", -46 + k * 15.4, -30, 9); g.strokeStyle = pele; g.lineWidth = 9; g.beginPath(); g.moveTo(-12, -24); g.lineTo(-12, 0); g.moveTo(12, -24); g.lineTo(12, 0); g.stroke(); } else { g.strokeStyle = "#2f4a86"; g.lineWidth = 17; g.beginPath(); g.moveTo(-10, -60); g.lineTo(-15, 0); g.moveTo(10, -60); g.lineTo(15, 0); g.stroke(); }
    g.fillStyle = roupa; g.beginPath(); g.roundRect(-24, -122, 48, 66, 12); g.fill(); g.strokeStyle = "rgba(255,255,255,.45)"; g.lineWidth = 3; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-22, -108 + k * 17); g.lineTo(22, -108 + k * 17); g.moveTo(-13 + k * 13, -120); g.lineTo(-13 + k * 13, -62); g.stroke(); }
    g.strokeStyle = pele; g.lineWidth = 11; g.beginPath(); g.moveTo(-22, -112); g.lineTo(-52, -140); g.moveTo(22, -112); g.lineTo(52, -136); g.stroke();
    bola(g, pele, 0, -146, 23); bola(g, "#2a1a18", -8, -146, 3); bola(g, "#2a1a18", 8, -146, 3); g.strokeStyle = "#7a2a22"; g.lineWidth = 3; g.beginPath(); g.arc(0, -141, 9, 0.3, 2.8); g.stroke();
    if (saia) { bola(g, "#3a2018", -25, -150, 9, 20); bola(g, "#3a2018", 25, -150, 9, 20); bola(g, "#3a2018", 0, -165, 23, 11); bola(g, "#e5484d", 25, -134, 6); bola(g, "#e5484d", -25, -134, 6); } else { bola(g, "#d9a848", 0, -163, 44, 9); g.fillStyle = "#e8bd62"; g.beginPath(); g.roundRect(-21, -192, 42, 30, [16, 16, 0, 0]); g.fill(); g.fillStyle = "#b0342f"; g.fillRect(-21, -171, 42, 7); }
    g.restore();
  };
  pessoa(180, 950, 1.05, "#3aa6a0", "#8d5a3c", false); pessoa(300, 955, 1, "#e86aa0", "#c98a5f", true); pessoa(480, 935, 0.9, "#e5484d", "#e0a97c", false); pessoa(585, 940, 0.85, "#f0a63c", "#6f432c", true);
  pessoa(1020, 940, 0.88, "#8bcf5a", "#c98a5f", false); pessoa(1125, 938, 0.9, "#4f7fe0", "#8d5a3c", true); pessoa(1310, 955, 1, "#f08a3c", "#6f432c", false); pessoa(1435, 955, 1.05, "#c04ad0", "#e0a97c", true);
}

function mata(g, rng) {
  g.fillStyle = degrade(g, 0, 0, 1600, 1000, ["#cfe9a0", "#5fb07a", "#1c6a5a", "#0d3a3f"]); g.fillRect(0, 0, LARG, ALT);
  for (let k = 0; k < 9; k++) forma(g, "rgba(255,250,200,.10)", [[k * 150 - 60, 0], [k * 150 + 30, 0], [k * 150 + 520, 1000], [k * 150 + 330, 1000]]);
  for (let k = 0; k < 9; k++) { const x = 60 + k * 190 + rng() * 70, w = 18 + rng() * 32; g.fillStyle = degrade(g, x, 0, x + w, 0, ["#2c5648", "#4b7a5c", "#1e4339"]); g.fillRect(x, 0, w, 1000); }
  const verdes = ["#1c5a45", "#2b7a50", "#3f9a58", "#6dbb5c", "#17504f", "#8fce62"];
  for (let k = 0; k < 150; k++) { const b = rng() * 4; const x = b < 1 ? rng() * 380 - 60 : b < 2 ? 1280 + rng() * 380 : rng() * LARG, y = b < 2 ? rng() * ALT : b < 3 ? rng() * 210 - 40 : 790 + rng() * 240; folha(g, verdes[Math.floor(rng() * 6)], x, y, 130 + rng() * 150, 28 + rng() * 34, rng() * TAU); }
  // queda-d'água ao fundo
  forma(g, "#35605a", [[1000, 330], [1290, 300], [1330, 800], [960, 800]]); g.fillStyle = degrade(g, 0, 320, 0, 790, ["#f4fffb", "#a8dfe2"]); g.fillRect(1085, 316, 118, 480);
  for (let k = 0; k < 42; k++) { g.fillStyle = k % 2 ? "rgba(255,255,255,.6)" : "rgba(80,160,180,.35)"; g.fillRect(1088 + rng() * 108, 320 + rng() * 400, 5, 30 + rng() * 90); }
  bola(g, "#4fa9ad", 1150, 815, 270, 52); for (let k = 0; k < 40; k++) bola(g, "rgba(255,255,255,.38)", 1145 + (rng() - 0.5) * 330, 805 + (rng() - 0.5) * 52, 8 + rng() * 26, 3 + rng() * 6);
  // galho
  g.strokeStyle = "#5b3a26"; g.lineCap = "round"; g.lineWidth = 46; g.beginPath(); g.moveTo(-30, 760); g.bezierCurveTo(300, 700, 620, 760, 1040, 640); g.stroke(); g.strokeStyle = "#7f5537"; g.lineWidth = 15; g.beginPath(); g.moveTo(-30, 748); g.bezierCurveTo(300, 688, 620, 748, 1030, 632); g.stroke();
  for (let k = 0; k < 15; k++) folha(g, verdes[k % 6], 90 + k * 66, 735 - (k > 10 ? (k - 10) * 20 : 0), 95 + rng() * 60, 26, (k % 2 ? 0.7 : -0.9) + rng() * 0.4);
  // tucano
  g.save(); g.translate(560, 470);
  forma(g, "#10141c", [[-95, 130], [-30, 170], [-120, 420], [-178, 400]]); forma(g, "#c8332f", [[-80, 175], [-36, 188], [-62, 245], [-104, 232]]);
  bola(g, "#141923", -10, 70, 128, 200, 0.28); bola(g, "#263043", -60, 110, 66, 142, 0.34);
  g.strokeStyle = "rgba(120,150,190,.35)"; g.lineWidth = 4; for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(-60 + k * 5, 10 + k * 32, 48, 0.5, 2.3); g.stroke(); }
  bola(g, "#141923", 52, -100, 96, 92); bola(g, "#fff3d0", 72, -28, 74, 92, -0.2); bola(g, "#ffd24d", 78, -12, 54, 62, -0.2); bola(g, "#e0503c", 60, 62, 52, 15, -0.2);
  g.fillStyle = degrade(g, 120, -170, 400, 0, ["#ffcf3a", "#ff9a2e", "#f0622d"]); g.beginPath(); g.moveTo(118, -160); g.bezierCurveTo(260, -215, 420, -150, 418, 6); g.bezierCurveTo(360, -62, 230, -62, 124, -52); g.closePath(); g.fill();
  g.strokeStyle = "#8a3a1c"; g.lineWidth = 5; g.beginPath(); g.moveTo(122, -96); g.bezierCurveTo(250, -118, 360, -92, 412, -8); g.stroke(); bola(g, "#1a1a1f", 402, -30, 21, 32, -0.35); g.fillStyle = "#141923"; g.fillRect(112, -163, 13, 114);
  bola(g, "#3f9fd8", 78, -118, 36); bola(g, "#f6fbff", 80, -118, 23); bola(g, "#121212", 84, -118, 14); bola(g, "#fff", 90, -124, 5);
  g.strokeStyle = "#5f7fa0"; g.lineWidth = 12; for (const x of [-8, 40]) { g.beginPath(); g.moveTo(x, 236); g.lineTo(x + 6, 270); g.lineTo(x + 28, 278); g.moveTo(x + 6, 270); g.lineTo(x - 14, 280); g.stroke(); } g.restore();
  const flor = (x, y, s, a, b) => { for (let k = 0; k < 6; k++) folha(g, k % 2 ? a : b, x, y, 72 * s, 25 * s, (k / 6) * TAU + x, "rgba(255,255,255,.35)"); bola(g, "#ffd34d", x, y, 14 * s); for (let k = 0; k < 6; k++) bola(g, "#c8642a", x + Math.cos(k) * 8 * s, y + Math.sin(k) * 8 * s, 2.6 * s); };
  [[120, 180, 1.1, "#ef4f7a", "#ff86a4"], [1480, 250, 1.25, "#f58a3c", "#ffb35c"], [300, 910, 1.3, "#a65bd6", "#cf8df0"], [1390, 900, 1.35, "#ef4f7a", "#ff86a4"], [780, 930, 1, "#ffb52e", "#ffe07a"], [900, 120, 0.9, "#a65bd6", "#cf8df0"], [70, 560, 0.95, "#f58a3c", "#ffb35c"], [1530, 620, 0.9, "#e84f4f", "#ff8a7a"]].forEach((f) => flor(...f));
  for (const [x, y, s, c, r] of [[1010, 250, 1, "#3e8cf0", 0.3], [1300, 480, 0.8, "#ffcf3a", -0.4], [330, 330, 0.75, "#3e8cf0", -0.5], [980, 860, 0.7, "#ff7a4d", 0.5]]) { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); for (const d of [-1, 1]) { bola(g, "#14202c", d * 37, -20, 42, 32, d * -0.5); bola(g, c, d * 37, -20, 33, 24, d * -0.5); bola(g, "#14202c", d * 27, 22, 28, 23, d * 0.5); bola(g, c, d * 27, 22, 20, 16, d * 0.5); bola(g, "#fff", d * 55, -28, 5); } bola(g, "#14202c", 0, 0, 6, 32); g.restore(); }
}

export const CENAS = [
  { id: "baia", nome: "Baía ao amanhecer", alt: "Barcos a vela coloridos em uma baía ao nascer do sol, com um bondinho subindo o morro.", pintar: baia, semente: 11 },
  { id: "casario", nome: "Casario colonial", alt: "Casas coloridas em uma rua de pedra, com uma igreja no alto e um carrinho de frutas.", pintar: casario, semente: 22 },
  { id: "festa", nome: "Festa junina", alt: "Pares dançando em volta da fogueira, sob bandeirinhas e balões de papel.", pintar: festa, semente: 33 },
  { id: "mata", nome: "Tucano na mata", alt: "Um tucano em um galho, entre folhas, flores, borboletas e uma queda-d'água.", pintar: mata, semente: 44 },
];

/** Pinta a cena em um canvas novo, na largura pedida em pixels. */
export function pintarCena(cena, larguraPx) {
  const c = document.createElement("canvas"), k = larguraPx / LARG;
  c.width = larguraPx; c.height = Math.round(ALT * k);
  const g = c.getContext("2d"); g.scale(k, k);
  cena.pintar(g, criarRng(cena.semente));
  return c;
}

/** Recorta uma foto ao centro, em 16:10 ou 10:16. A foto não sai do aparelho. */
export async function prepararFoto(arquivo) {
  const img = await createImageBitmap(arquivo);
  const emPe = img.height > img.width, larg = emPe ? ALT : LARG, alt = emPe ? LARG : ALT;
  const c = document.createElement("canvas"); c.width = larg * 1.5; c.height = alt * 1.5;
  const k = Math.max(c.width / img.width, c.height / img.height), w = img.width * k, h = img.height * k;
  c.getContext("2d").drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
  img.close();
  return { canvas: c, larg, alt };
}
