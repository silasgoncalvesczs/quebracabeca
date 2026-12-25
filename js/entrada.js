// Mouse, toque e teclado. atual() devolve a partida em andamento, ou null.
import { som } from "./sons.js";

export function ligarEntrada(canvas, atual, { falar, acao }) {
  const dedos = new Map(); let gesto = null, pinca = null;
  const doisDedos = () => { const [a, b] = [...dedos.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
  const soltar = (p) => { if (!p.soltar() ) som.tocar("soltar"); };

  canvas.addEventListener("pointerdown", (e) => {
    const p = atual(); som.acordar(); if (!p?.livre || e.button > 0) return;
    e.preventDefault(); canvas.focus({ preventScroll: true });
    try { canvas.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ }
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.size === 2) { if (p.preso) soltar(p); gesto = null; pinca = doisDedos(); return; }
    if (dedos.size > 2) return;
    const toque = e.pointerType !== "mouse", x = e.clientX, y = e.clientY;
    gesto = { id: e.pointerId, x, y, ux: x, uy: y, toque, peca: p.pegarEm(x, y, toque ? 10 : 0), bandeja: p.sobreBandeja(x, y), tipo: null };
  });

  canvas.addEventListener("pointermove", (e) => {
    const p = atual(), x = e.clientX, y = e.clientY; if (!p) return;
    if (!dedos.has(e.pointerId)) { if (e.pointerType === "mouse") canvas.style.cursor = p.livre && p.pegarEm(x, y) ? "grab" : ""; return; }
    dedos.set(e.pointerId, [x, y]);
    if (pinca) { if (dedos.size === 2) { const n = doisDedos(); if (pinca.d > 10) p.zoom(n.d / pinca.d, n.x, n.y); p.deslizar(n.x - pinca.x, n.y - pinca.y); pinca = n; } return; }
    const s = gesto; if (!s || s.id !== e.pointerId || !p.livre) return;
    if (!s.tipo && Math.hypot(x - s.x, y - s.y) > (s.toque ? 8 : 4)) {
      const lado = p.bandeja?.lado, ao = Math.abs(lado ? y - s.y : x - s.x), fora = lado ? s.x - x : s.y - y;
      // na bandeja: ao longo dela rola; em direção à mesa pega a peça
      if (s.bandeja) s.tipo = s.peca && (fora > ao * 0.7 || p.rolagemMax() === 0) ? "peca" : "rolar";
      else s.tipo = s.peca ? "peca" : "mesa";
      if (s.tipo === "peca") { p.pegar(s.peca, s.x, s.y, s.toque && s.bandeja ? 34 : 0); som.tocar("pegar"); canvas.style.cursor = "grabbing"; }
    }
    // uma rolagem que sai da bandeja leva a peça junto
    if (s.tipo === "rolar" && s.peca && !p.sobreBandeja(x, y)) { s.tipo = "peca"; p.pegar(s.peca, x, y, s.toque ? 34 : 0); som.tocar("pegar"); }
    if (s.tipo === "peca") p.arrastar(x, y);
    if (s.tipo === "mesa") p.deslizar(x - s.ux, y - s.uy);
    if (s.tipo === "rolar") p.rolar(p.bandeja?.lado ? s.uy - y : s.ux - x);
    s.ux = x; s.uy = y;
  });

  const levantar = (e, cancelado) => {
    if (!dedos.delete(e.pointerId)) return;
    if (pinca) { if (dedos.size < 2) pinca = null; return; }
    const s = gesto, p = atual(); if (!s || s.id !== e.pointerId) return; gesto = null; if (!p) return;
    canvas.style.cursor = "";
    if (p.preso) soltar(p);
    else if (!s.tipo && s.peca && !cancelado && p.livre && p.girar(s.peca.i)) som.tocar("girar");
  };
  canvas.addEventListener("pointerup", (e) => levantar(e, false));
  canvas.addEventListener("pointercancel", (e) => levantar(e, true));
  canvas.addEventListener("lostpointercapture", (e) => levantar(e, true));

  canvas.addEventListener("contextmenu", (e) => {
    e.preventDefault(); const p = atual(); if (!p?.livre || matchMedia("(pointer: coarse)").matches) return;
    const alvo = p.preso ? p.preso.i : p.pegarEm(e.clientX, e.clientY)?.i;
    if (alvo !== undefined && p.girar(alvo, -1)) som.tocar("girar");
  });

  let ultimaRoda = 0;
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault(); const p = atual(); if (!p?.livre) return;
    const d = e.deltaY * (e.deltaMode === 1 ? 30 : 1);
    if (p.preso) { if (e.timeStamp - ultimaRoda > 160 && d && p.girar(p.preso.i, d > 0 ? 1 : -1)) { ultimaRoda = e.timeStamp; som.tocar("girar"); } return; }
    if (p.sobreBandeja(e.clientX, e.clientY)) p.rolar(d || e.deltaX);
    else p.zoom(Math.exp(-Math.max(-120, Math.min(120, d)) * 0.002), e.clientX, e.clientY);
  }, { passive: false });

  addEventListener("keydown", (e) => {
    const p = atual(); if (!p || e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
    const t = e.key.toLowerCase();
    if (t === "escape") { if (p.preso) soltar(p); else acao("voltar"); return; }
    if (!p.livre) return;
    if (t === "h") return acao("dica");
    if (t === "0") return p.verTudo();
    if (t === "+" || t === "=" || t === "-") return p.zoom(t === "-" ? 0.8 : 1.25, ...p.centro);
    if (p.preso) { if (t === "r" && p.girar(p.preso.i, e.shiftKey ? -1 : 1)) som.tocar("girar"); return; }
    const J = p.jogo;
    if (t === "n" || t === "p") {
      const vistos = new Set(), L = J.ordem.filter((i) => !vistos.has(J.pecas[i].g) && vistos.add(J.pecas[i].g));
      const em = p.selecao < 0 ? -1 : L.findIndex((i) => J.pecas[i].g === J.pecas[p.selecao].g);
      p.selecao = L[t === "n" ? (em + 1) % L.length : (Math.max(em, 0) - 1 + L.length) % L.length];
      const q = J.pecas[p.selecao], n = J.grupo(q.g).length; if (!q.bandeja) J.subir(q.g); p.mostrarNaBandeja(q); p.sujo = true;
      canvas.focus({ preventScroll: true });
      falar(`Peça ${q.i + 1}${n > 1 ? `, em um bloco de ${n}` : ""}${q.r ? `, virada ${q.r * 90} graus` : ""}`); return;
    }
    if (p.selecao < 0 || document.activeElement?.closest("button")) return;
    const i = p.selecao, q = J.pecas[i], seta = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[t];
    if (t === "r") { if (p.girar(i, e.shiftKey ? -1 : 1)) som.tocar("girar"); }
    else if (seta) {
      e.preventDefault(); p.comecar();
      if (q.bandeja) { q.bandeja = false; [q.x, q.y] = p.paraMesa(...p.centro); p.assentar([q]); J.subir(q.g); }
      const passo = J.corte.u * (e.shiftKey ? 0.6 : 0.12); J.mover(q.g, seta[0] * passo, seta[1] * passo); p.conter(q.g); p.mudou();
    } else if (t === "enter" || t === " ") {
      e.preventDefault(); if (q.bandeja) return; p.comecar(); if (!p.tentarUnir(q.g)) { som.tocar("soltar"); falar("Nada encaixou aqui."); }
    }
  });
}
