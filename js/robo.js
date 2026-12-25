// O adversário: um robô simulado, não uma gravação. A agenda diz em que segundo ele une cada peça.
import { criarRng } from "./util.js";

export const NIVEIS = {
  sem: { nome: "Sem robô", ritmo: 0 },
  calmo: { nome: "Calmo", ritmo: 14 },
  medio: { nome: "Médio", ritmo: 8 },
  veloz: { nome: "Veloz", ritmo: 4.5 },
};

export class Robo {
  constructor(n, nivel, semente) {
    this.n = n;
    const ritmo = NIVEIS[nivel]?.ritmo ?? 0;
    this.ativo = ritmo > 0;
    this.agenda = [];
    if (!this.ativo) return;
    const rng = criarRng(semente ^ 0x1b873593);
    let t = ritmo * 1.5; // olha a mesa antes de começar
    for (let k = 1; k < n; k++) {
      const falta = 1 - k / n; // quanto menos peças sobram, mais rápido
      t += ritmo * (0.55 + 0.9 * falta) * (0.5 + rng());
      this.agenda.push(t);
    }
  }

  get total() { return this.agenda.at(-1) ?? Infinity; }

  unidasEm(t) {
    let a = 0, b = this.agenda.length;
    while (a < b) { const m = (a + b) >> 1; if (this.agenda[m] <= t) a = m + 1; else b = m; }
    return a ? a + 1 : 0; // a primeira união junta duas peças
  }
}
