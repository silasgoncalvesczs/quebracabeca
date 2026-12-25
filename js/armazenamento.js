// Guarda progresso, recordes e preferências no navegador. Se ele recusar, o jogo segue sem salvar.
const PREFIXO = "quebra-cabeca:";

export function ler(chave) {
  try { return JSON.parse(localStorage.getItem(PREFIXO + chave)); } catch { return null; }
}
export function gravar(chave, valor) {
  try { localStorage.setItem(PREFIXO + chave, JSON.stringify(valor)); return true; } catch { return false; }
}
export function apagar(chave) {
  try { localStorage.removeItem(PREFIXO + chave); } catch { /* nada a fazer */ }
}
