// Sons curtos feitos na hora, sem arquivos de áudio.
let ctx = null;
export const som = {
  ligado: true,
  acordar() {
    if (!this.ligado) return;
    try { ctx ??= new AudioContext(); if (ctx.state === "suspended") ctx.resume().catch(() => {}); } catch { ctx = null; }
  },
  nota(freq, inicio, dur, vol, tipo = "sine") {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + inicio;
    o.type = tipo; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
  },
  tocar(nome) {
    if (!this.ligado || ctx?.state !== "running") return;
    if (nome === "pegar") this.nota(420, 0, 0.04, 0.05, "triangle");
    if (nome === "soltar") this.nota(170, 0, 0.09, 0.12, "triangle");
    if (nome === "girar") this.nota(560, 0, 0.05, 0.06, "triangle");
    if (nome === "unir") { this.nota(523, 0, 0.12, 0.1); this.nota(784, 0.06, 0.2, 0.09); }
    if (nome === "robo") { this.nota(392, 0, 0.25, 0.08); this.nota(330, 0.18, 0.35, 0.08); }
    if (nome === "fim") [523, 659, 784, 1047].forEach((f, i) => this.nota(f, i * 0.12, 0.6, 0.1));
  },
};
