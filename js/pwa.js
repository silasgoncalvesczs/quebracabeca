// Instalação como aplicativo e registro do modo offline.
export function ligarInstalacao(botoes, ajudaIos) {
  const mostrar = (sim) => { for (const b of botoes) b.hidden = !sim; };
  const instalado = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  // o iPad se apresenta como Mac, mas tem tela de toque
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let convite = null;

  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); convite = e; mostrar(true); });
  addEventListener("appinstalled", () => { convite = null; mostrar(false); });
  if (ios && !instalado) mostrar(true); // o iOS não tem convite: mostramos o caminho
  for (const b of botoes) b.onclick = async () => {
    if (!convite) { if (ios) ajudaIos.showModal(); return; }
    const c = convite; convite = null; mostrar(false); // cada convite só pode ser usado uma vez
    await c.prompt();
  };

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => { /* sem modo offline, o jogo segue normal */ });
}
